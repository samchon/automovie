import type { AutoMovieVector3Tuple, IAutoMovieMeshQueryHierarchy } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballSupport } from "./IMetaballSupport";
import { boundMetaball } from "./boundMetaball";
import { certifyMetaballCell } from "./certifyMetaballCell";
import { extractMetaball } from "./extractMetaball";
import { narrowMetaball } from "./narrowMetaball";

type Node = IAutoMovieMeshQueryHierarchy<IMetaballSupport>;

const ball = (x: number, y: number, z: number, radius: number, strength: number): IMetaballSupport => ({
  centre: [x, y, z],
  low: [x - radius, y - radius, z - radius],
  high: [x + radius, y + radius, z + radius],
  radius,
  strength,
  derivative: (-6 * strength) / radius,
});

/** The same tree, which counts each time that one of its nodes is asked. */
const counted = (node: Node, tell: () => void): Node => {
  const children = node.type === "branch"
    ? { left: counted(node.left, tell), right: counted(node.right, tell) }
    : { triangles: node.triangles };
  return {
    low: node.low,
    high: node.high,
    ...children,
    get type() {
      tell();
      return node.type;
    },
  } as Node;
};

const flatten = (node: Node): IMetaballSupport[] =>
  node.type === "branch" ? [...flatten(node.left), ...flatten(node.right)] : [...node.triangles];

// A rod of balls a quarter of a radius apart, whose density stays about 1.28 along the box.
const rod: IMetaballSupport[] = Array.from({ length: 41 }, (_, index) =>
  ball(index / 4 - 1, 0, 0, 1, 0.35));
const low: AutoMovieVector3Tuple = [0, -0.05, -0.05];
const high: AutoMovieVector3Tuple = [8, 0.05, 0.05];

test.each([
  ["inside", rod, true],
  ["bridge", rod, true],
  // The last balls are missing, so the end of the box is empty.
  ["inside", rod.slice(0, 30), false],
  ["outside", rod.map((support) => ({ ...support, strength: 0.2 })), true],
] as const)("halves a box %s without a second walk of the tree", (domain, supports, proven) => {
  let nodes: number = 0;
  const tree: Node = counted(buildMeshQueryHierarchy([...supports]), () => void ++nodes);
  boundMetaball(tree, low, high, domain === "bridge");
  const walk: number = nodes;

  const boxes: string[] = [];
  nodes = 0;
  const result: boolean = certifyMetaballCell(tree, low, high, domain, (node, a, b, segment, reached) => {
    const interval = boundMetaball(node, a, b, segment, reached);
    boxes.push(JSON.stringify([a, b, interval]));
    return interval;
  });
  assert.equal(result, proven);
  assert.ok(boxes.length > 20, `${boxes.length} boxes`);
  assert.equal(nodes, walk);

  // Asking the whole tree for each box gives the same boxes and the same bounds, and walks each time.
  const whole: string[] = [];
  nodes = 0;
  const again: boolean = certifyMetaballCell(tree, low, high, domain, (_, a, b, segment) => {
    const interval = boundMetaball(tree, a, b, segment);
    whole.push(JSON.stringify([a, b, interval]));
    return interval;
  });
  assert.equal(again, proven);
  assert.deepEqual(boxes, whole);
  assert.ok(nodes > 20 * walk / 4, `${nodes} nodes against ${walk}`);
});

test("proves a full box at one bound, finds a closed hollow and leaves what it cannot decide open", () => {
  const boxesOf = (supports: IMetaballSupport[], reach: number) => {
    const boxes: { size: number; interval: [number, number] }[] = [];
    const proven: boolean = certifyMetaballCell(
      buildMeshQueryHierarchy(supports),
      [-reach, -reach, -reach],
      [reach, reach, reach],
      "inside",
      (node, a, b, segment, reached) => {
        const interval = boundMetaball(node, a, b, segment, reached);
        boxes.push({ size: (b[0] - a[0]) * (b[1] - a[1]) * (b[2] - a[2]), interval });
        return interval;
      },
    );
    return { proven, boxes };
  };
  const full = boxesOf([ball(0, 0, 0, 1, 2)], 0.2);
  assert.deepEqual([full.proven, full.boxes.length], [true, 1]);

  // Eight balls on the corners of a cube leave its middle empty.
  const shell = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((y) => [-1, 1].map((z) => ball(0.5 * x, 0.5 * y, 0.5 * z, 0.8, 30))));
  assert.ok(boundMetaball(buildMeshQueryHierarchy(shell), [-0.05, -0.05, -0.05], [0.05, 0.05, 0.05], false)[1] < 0.1);
  assert.equal(boxesOf(shell, 0.5).proven, false);

  // The least density on the box is 1 + 1e-9, at its corners. The bound of a half adds the far ends of
  // both balls, which is less, so no half at the corner proves it.
  const far: number = 1 - 0.5 * 0.5 - 2 * 0.2 * 0.2;
  const near: number = 1 - 0.1 * 0.1 - 2 * 0.2 * 0.2;
  const strength: number = (1 + 1e-9) / (far * far * far + near * near * near);
  const open = boxesOf([ball(-0.3, 0, 0, 1, strength), ball(0.3, 0, 0, 1, strength)], 0.2);
  assert.equal(open.proven, false);
  assert.ok(Math.abs(open.boxes.at(-1)!.size - (0.4 * 0.4 * 0.4) / 4096) <= 1e-12, "the twelfth half");
  assert.ok(open.boxes.at(-1)!.interval[1] > 1, "undecided, not empty");
});

test("bounds total sub-box evaluations on an adversarial depth-12 cell instead of expanding 8191 nodes", () => {
  const leaf: Node = {
    type: "leaf",
    low: [0, 0, 0],
    high: [1, 1, 1],
    triangles: [ball(0.5, 0.5, 0.5, 2, 1)],
  };
  let calls: number = 0;
  // Every ancestor stays undecided [0.99, 1.01]; only depth-12 leaves (volume 1/4096)
  // report [1, 1]. Without a per-cell evaluation cap this expands 2^13 - 1 = 8191 boxes.
  const proven: boolean = certifyMetaballCell(
    leaf,
    [0, 0, 0],
    [1, 1, 1],
    "inside",
    (_node, a, b) => {
      ++calls;
      const volume: number = (b[0] - a[0]) * (b[1] - a[1]) * (b[2] - a[2]);
      return volume <= 1 / 4096 + 1e-12 ? [1, 1] : [0.99, 1.01];
    },
  );
  assert.ok(calls <= 256, `expected <= 256 sub-box evaluations, got ${calls}`);
  assert.equal(proven, false);
});

test("asks within a tile only the nodes that the tile meets", () => {
  // Clusters of 32 balls: one in the tile, one beside it and three far away.
  const cluster = (x: number, y: number): IMetaballSupport[] =>
    Array.from({ length: 32 }, (_, index) => ball(x + 0.1 * (index % 8), y + 0.1 * (index >> 3), 0, 0.5, 1));
  const tree: Node = buildMeshQueryHierarchy(
    [[0, 0], [3, 0], [50, 0], [0, 50], [50, 50]].flatMap(([x, y]) => cluster(x!, y!)),
  );
  const from: AutoMovieVector3Tuple = [0, 0, 0];
  const meets = (node: Node, to: AutoMovieVector3Tuple): boolean =>
    to.every((end, axis) => end >= node.low[axis]! && from[axis]! <= node.high[axis]!);
  /** The nodes that a box from the origin looks at: those that it meets, and their children. */
  const looked = (node: Node, to: AutoMovieVector3Tuple): number =>
    node.type === "leaf" || !meets(node, to) ? 1 : 1 + looked(node.left, to) + looked(node.right, to);
  const ballsOf = (to: AutoMovieVector3Tuple): number => {
    // One walk gives the tile and the bounds that a second walk over the tile would give.
    let nodes: number = 0;
    const interval: [number, number] = [0, 0];
    const tile: Node = narrowMetaball(tree, from, to, interval)!;
    assert.deepEqual(interval, boundMetaball(tree, from, to, false));
    narrowMetaball(counted(tree, () => void ++nodes), from, to, [0, 0]);
    assert.ok(nodes <= looked(tree, to), `${nodes} nodes`);
    assert.ok(looked(tile, to) < looked(tree, to), "fewer nodes than from the root");
    // Every node that is left meets the tile, so none is looked at in vain.
    assert.equal(looked(tile, to), looked(tile, [99, 99, 99]));
    const cell: AutoMovieVector3Tuple = [0.1, 0.1, 0.1];
    assert.deepEqual(boundMetaball(tile, from, cell, false), boundMetaball(tree, from, cell, false));
    return flatten(tile).length;
  };
  const alone: number = ballsOf([0.3, 0.3, 0.3]);
  // The cluster in the tile, and at most one leaf of twelve that it shares with others.
  assert.ok(alone >= 32 && alone <= 32 + 12, `${alone} balls`);
  // A tile that meets both clusters keeps both.
  assert.ok(ballsOf([3, 0.3, 0.3]) > alone);
  const none: [number, number] = [0, 0];
  assert.equal(narrowMetaball(tree, [9, 9, 9], [10, 10, 10], none), null);
  assert.deepEqual(none, [0, 0]);
});

test("extracts the same surface and findings from a tree and from one flat list of its balls", () => {
  // Two rows of balls that blend, a small one apart from them and a gap that no sample sees.
  const balls: IMetaballSupport[] = [
    ...Array.from({ length: 24 }, (_, index) => ball(0.31 * index, 0.2 * (index % 3), 0.1 * (index % 2), 0.9, 1.7)),
    ball(3, 4, 0.4, 0.6, 5),
    ball(3.7, 4, 0.4, 0.6, 5),
  ];
  const tree: Node = buildMeshQueryHierarchy(balls);
  assert.equal(tree.type, "branch");
  const flat: Node = { type: "leaf", low: tree.low, high: tree.high, triangles: flatten(tree) };
  for (const spacing of [0.15, 0.4]) {
    const result = extractMetaball(tree, balls, { spacing });
    if (spacing === 0.15)
      assert.ok(result.value !== null, JSON.stringify(result.success ? [] : result.errors.map((e) => e.message)));
    assert.deepEqual(result, extractMetaball(flat, balls, { spacing }));
  }
});
