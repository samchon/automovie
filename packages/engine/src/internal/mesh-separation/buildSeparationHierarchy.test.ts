import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import type { IPreparedSeparationNode } from "./IPreparedSeparationNode";
import type { IResidentTriangle } from "./IResidentTriangle";
import { buildSeparationHierarchy } from "./buildSeparationHierarchy";

test("mesh separation keeps stable leaf order when the triangle centres tie", () => {
  const triangles: IResidentTriangle[] = Array.from({ length: 25 }, (_, id) => {
    const radius: number = 1 + (id % 3);
    const vertices: IAutoMovieVector3[] = [
      { x: -radius, y: -1, z: -1 },
      { x: radius, y: 1, z: 1 },
      { x: radius, y: -1, z: -1 },
    ];
    return {
      id,
      low: [-radius, -1, -1],
      high: [radius, 1, 1],
      centre: [0, 0, 0],
      vertices,
      reference: vertices,
    };
  });
  const root: ReturnType<typeof buildSeparationHierarchy> = buildSeparationHierarchy(triangles);
  assert.deepEqual(root.corners, [{ x: -3, y: -1, z: -1 }, { x: 3, y: 1, z: 1 }]);
  assert.ok(root.type === "branch" && root.left.type === "leaf" && root.right.type === "branch");
  assert.ok(root.right.left.type === "leaf" && root.right.right.type === "leaf");
  assert.deepEqual(root.left.triangles.map(({ id }) => id), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(root.right.left.triangles.map(({ id }) => id), [12, 13, 14, 15, 16, 17]);
  assert.deepEqual(root.right.right.triangles.map(({ id }) => id), [18, 19, 20, 21, 22, 23, 24]);
});

test("mesh separation selects each median instead of sorting every branch", () => {
  // 3,072 triangles split eight times into 256 leaves of 12. Quantized
  // centres tie often, and the box shapes change the split axis per branch.
  const count: number = 3072;
  const levels: number = 8;
  const leaves: number = 256;
  let seed: number = 12345;
  function draw(): number {
    // Numerical Recipes' 32-bit linear congruential generator.
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }
  const plain: IResidentTriangle[] = [];
  for (let id: number = 0; id < count; ++id) {
    const centre: number[] = [
      Math.floor(draw() * 64),
      Math.floor(draw() * 32),
      Math.floor(draw() * 16),
    ];
    const low: number[] = centre.map((value: number): number => value - 0.25);
    const high: number[] = centre.map((value: number): number => value + 0.25);
    const vertices: IAutoMovieVector3[] = [
      { x: low[0]!, y: low[1]!, z: low[2]! },
      { x: high[0]!, y: high[1]!, z: high[2]! },
      { x: high[0]!, y: low[1]!, z: high[2]! },
    ];
    plain.push({ id, low, high, centre, vertices, reference: vertices });
  }
  let reads: number = 0;
  const counted: IResidentTriangle[] = plain.map(
    (triangle: IResidentTriangle): IResidentTriangle => ({
      ...triangle,
      get centre(): number[] {
        ++reads;
        return triangle.centre;
      },
    }),
  );
  const root: IPreparedSeparationNode = buildSeparationHierarchy(counted);

  // The documented order: a stable sort of each branch by its widest-axis
  // centre, split at the median, with leaves in their parent's sorted order.
  function reference(entries: IResidentTriangle[]): IPreparedSeparationNode {
    const low: number[] = [0, 1, 2].map((axis: number): number =>
      Math.min(...entries.map((entry) => entry.low[axis]!)),
    );
    const high: number[] = [0, 1, 2].map((axis: number): number =>
      Math.max(...entries.map((entry) => entry.high[axis]!)),
    );
    const corners: [IAutoMovieVector3, IAutoMovieVector3] = [
      { x: low[0]!, y: low[1]!, z: low[2]! },
      { x: high[0]!, y: high[1]!, z: high[2]! },
    ];
    if (entries.length <= 12) return { type: "leaf", corners, triangles: entries };
    let axis: number = 0;
    for (let candidate: number = 1; candidate < 3; ++candidate)
      if (high[candidate]! - low[candidate]! > high[axis]! - low[axis]!)
        axis = candidate;
    const sorted: IResidentTriangle[] = entries
      .slice()
      .sort((a, b): number => a.centre[axis]! - b.centre[axis]!);
    const middle: number = Math.floor(sorted.length / 2);
    return {
      type: "branch",
      corners,
      left: reference(sorted.slice(0, middle)),
      right: reference(sorted.slice(middle)),
    };
  }
  function shape(node: IPreparedSeparationNode): unknown {
    return node.type === "leaf"
      ? { corners: node.corners, ids: node.triangles.map(({ id }) => id) }
      : { corners: node.corners, left: shape(node.left), right: shape(node.right) };
  }
  assert.deepEqual(shape(root), shape(reference(plain)));

  // Each comparison reads two centres. Hoare selection of a median costs
  // 2n + 2n ln 2 < 4n expected comparisons per level (Knuth, TAOCP 3,
  // 5.2.2 Ex. 32), and merge-sorting a leaf of 12 costs at most
  // 12 * 4 - 2 ** 4 + 1 = 33. Sorting every branch instead costs about
  // n log2 n per level, which exceeds this bound.
  const comparisons: number = reads / 2;
  assert.ok(
    comparisons <= 4 * count * levels + 33 * leaves,
    `${comparisons} comparisons`,
  );
});
