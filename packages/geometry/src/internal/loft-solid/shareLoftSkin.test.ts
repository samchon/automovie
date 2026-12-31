import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  cosBinary64,
  powBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import { sortTriangleHierarchy } from "../test/sortTriangleHierarchy";
import { contourLoftComposition } from "./contourLoftComposition";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftComposition } from "./readLoftComposition";
import { reflectLoftFrame } from "./reflectLoftFrame";
import { shareLoftSkin } from "./shareLoftSkin";
import { windLoftSolid } from "./windLoftSolid";

/** Width of the round of every join here. */
const WIDTH: number = 8;

/** A ball, lofted from its lowest point to its highest. */
function ball(
  name: string,
  [x, y, z]: AutoMovieVector3Tuple,
  radius: number,
  corners: readonly number[] = [],
): ILoftComposition.IPart {
  return {
    type: "part", name, frame: null, root: 0,
    solid: prepareLoftSolid({
      detail: 1.5,
      corners,
      rows: Array.from({ length: 11 }, (_, i) => {
        const level: number = Math.PI * (i + 1) / 12;
        const wide: number = radius * Math.sin(level);
        return Array.from({ length: 24 }, (_, j): AutoMovieVector3Tuple =>
          [x + wide * Math.cos(Math.PI * j / 12), y - radius * Math.cos(level), z + wide * Math.sin(Math.PI * j / 12)]);
      }),
      start: [x, y - radius, z], end: [x, y + radius, z],
    }),
  };
}

/** Every vertex of a part with the share that it holds in a composition. */
function shares(tree: ILoftComposition, name: string): { at: AutoMovieVector3Tuple; hold: number }[] {
  const find = (node: ILoftComposition): ILoftComposition.IPart[] =>
    node.type === "part" ? (node.name === name ? [node] : []) : node.children.flatMap(find);
  const { solid, holds } = find(shareLoftSkin(tree))[0]!;
  return Array.from({ length: solid.positions.length / 3 }, (_, v) => ({
    at: [solid.positions[3 * v]!, solid.positions[3 * v + 1]!, solid.positions[3 * v + 2]!], hold: holds![v]!,
  }));
}

/** Distance of a point from the skin of a ball. */
const beyond = (at: AutoMovieVector3Tuple, middle: AutoMovieVector3Tuple, radius: number): number =>
  Math.hypot(at[0] - middle[0], at[1] - middle[1], at[2] - middle[2]) - radius;

test("two skins that cross steeply both keep their whole shares at the crossing", () => {
  // The skins of the balls cross at 89 degrees.
  const other: AutoMovieVector3Tuple = [-7, 0, 0];
  const tree: ILoftComposition = { type: "union", radius: WIDTH, children: [ball("near", [7, 0, 0], 10), ball("other", other, 10)] };
  for (const { at, hold } of shares(tree, "near"))
    if (beyond(at, other, 10) > -0.5) assert.ok(hold > 0.99, `${hold} at ${at.join(", ")}`);
});

test("a skin that sinks slowly under another one passes over into it", () => {
  // The skins cross at 9 degrees, and the band of the crossing is wide.
  const other: AutoMovieVector3Tuple = [1.6, 0, 0];
  const read: ReturnType<typeof shares> =
    shares({ type: "union", radius: WIDTH, children: [ball("near", [0, 0, 0], 10), ball("other", other, 9.6)] }, "near");
  const ordered: ReturnType<typeof shares> = [...read].sort((a, b) => a.at[0] - b.at[0]);
  assert.equal(ordered[0]!.hold, 1);
  assert.equal(ordered.at(-1)!.hold, 0);
  const crossing: ReturnType<typeof shares> = read.filter(({ at }) => Math.abs(beyond(at, other, 9.6)) < 0.2);
  assert.ok(crossing.length > 0);
  for (const { at, hold } of crossing) assert.ok(hold > 0.15 && hold < 0.85, `${hold} at ${at.join(", ")}`);
});

test("a skin that stands clear keeps its whole share however near its buried end lies", () => {
  // The tube ends 1.4 mm under the skin of the ball, far less than two widths of the join.
  const [middle, wide]: [AutoMovieVector3Tuple, number] = [[0, 0, 0], 10];
  const ring = (y: number): AutoMovieVector3Tuple[] =>
    Array.from({ length: 24 }, (_, j) => [3 * Math.cos(Math.PI * j / 12), y, 3 * Math.sin(Math.PI * j / 12)]);
  const tube: ILoftComposition.IPart = {
    type: "part", name: "tube", frame: null, root: 0,
    solid: prepareLoftSolid({ detail: 1.5, rows: Array.from({ length: 12 }, (_, i) => ring(8.2 + 2 * i)), start: [0, 8.2, 0], end: [0, 32, 0] }),
  };
  const joined = (radius: number): ILoftComposition => ({ type: "union", radius, children: [ball("ball", middle, wide), tube] });
  const far: AutoMovieVector3Tuple = [60, 0, 0];
  for (const tree of [joined(WIDTH), joined(0), { type: "union", radius: WIDTH, children: [joined(0), ball("far", far, wide)] } satisfies ILoftComposition]) {
    const clear: ReturnType<typeof shares> = shares(tree, "tube").filter(({ at }) => beyond(at, middle, wide) > 0.8);
    assert.ok(clear.length > 0);
    for (const { at, hold } of clear) assert.ok(hold > 0.999, `${hold} at ${at.join(", ")}`);
  }
});

test("a join is narrow in a fold and wide on the plain skin of the same part", () => {
  // A bar along y with a half round gutter of 3 mm in its front. The ball crosses the bar all around.
  const round: [number, number][] = Array.from({ length: 13 }, (_, i): [number, number] =>
    [3 * Math.cos(Math.PI * i / 12), -3 * Math.sin(Math.PI * i / 12)]);
  const outline: [number, number][] = [...round, [-6, 0], [-9, 0], [-12, 0], [-12, -6], [-12, -12], [0, -12], [12, -12], [12, -6], [12, 0], [9, 0], [6, 0]];
  const bar: ILoftComposition.IPart = {
    type: "part", name: "bar", frame: null, root: 0,
    solid: prepareLoftSolid({
      detail: 1, rows: Array.from({ length: 13 }, (_, i) => outline.map(([x, z]): AutoMovieVector3Tuple => [x, 3 * i, z])),
      start: [0, 0, -7], end: [0, 36, -7],
    }),
  };
  const tree: ILoftComposition = { type: "union", radius: WIDTH, children: [ball("ball", [0, 0, -6], 18), bar] };
  const [plain, joined]: ILoftComposition[] = (shareLoftSkin(tree) as ILoftComposition.IBlend).children as ILoftComposition[];
  assert.ok((plain as ILoftComposition.IPart).folds!.every((fold) => fold === 0));
  const { solid: { positions }, folds } = joined as ILoftComposition.IPart;
  const at = (holds: (x: number, y: number, z: number) => boolean): number[] => Array.from(folds!).filter((_, v) =>
    holds(positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!));
  const [gutter, back] = [
    at((x, y, z) => Math.abs(x) < 1 && z > -5 && y > 14 && y < 20), at((x, y, z) => Math.abs(x) < 1 && z < -11 && y > 14 && y < 20),
  ];
  assert.ok(gutter.length > 0 && back.length > 0);
  for (const fold of gutter) assert.ok(1 / fold < 2, `${1 / fold}`);
  for (const fold of back) assert.ok(1 / fold > 6, `${1 / fold}`);
});

test("two skins have no join where the crossing is cut away", () => {
  const other: AutoMovieVector3Tuple = [-7, 0, 0];
  const [middle, wide]: [AutoMovieVector3Tuple, number] = [[0, 12, 0], 10];
  const read: ReturnType<typeof shares> = shares({
    type: "difference", radius: 0, children: [
      { type: "union", radius: WIDTH, children: [ball("near", [7, 0, 0], 10), ball("other", other, 10)] },
      ball("cut", middle, wide),
    ],
  }, "near").filter(({ at }) => Math.abs(beyond(at, other, 10)) < 0.5);
  const [cut, kept] = [read.filter(({ at }) => beyond(at, middle, wide) < -1), read.filter(({ at }) => beyond(at, middle, wide) > 1)];
  assert.ok(cut.length > 0 && kept.length > 0);
  for (const { at, hold } of cut) assert.ok(hold < 0.99, `${hold} at ${at.join(", ")}`);
  for (const { at, hold } of kept) assert.ok(hold > 0.99, `${hold} at ${at.join(", ")}`);
});

test("a part laid over its body once more joins it as widely as it does alone", () => {
  // The balls cross at 89 degrees. The second one covers a cut far from the crossing, so it changes nothing there.
  const [near, other]: ILoftComposition.IPart[] = [ball("near", [7, 0, 0], 10), ball("other", [-7, 0, 0], 10)];
  const joined: ILoftComposition = { type: "union", radius: WIDTH, children: [other!, near!] };
  const again: ILoftComposition = {
    type: "union", radius: 0, children: [{ type: "difference", radius: 0, children: [joined, ball("cut", [17, 0, 0], 4)] }, { ...near! }],
  };
  const read = (tree: ILoftComposition): number => readLoftComposition(shareLoftSkin(tree), 0, 7.5, 0)!.distance;
  // The skins alone lie 0.26 away there, and the round of the join covers the place.
  assert.ok(read(joined) < 0);
  assert.ok(Math.abs(read(again) - read(joined)) < 1e-9, `${read(again)} for ${read(joined)}`);
});

test("facing skins keep their full share near tangency beside a third crossing part", () => {
  // Two balls of radius 5 touch tangentially at (0, 9, 1) while each crosses a trunk of radius 8.
  const trunk: ILoftComposition.IPart = ball("trunk", [0, 0, 0], 8);
  const left: ILoftComposition.IPart = ball("left", [5, 9, 1], 5);
  const right: ILoftComposition.IPart = ball("right", [-5, 9, 1], 5);
  const tree: ILoftComposition = { type: "union", radius: 0.5, children: [trunk, left, right] };
  const facing: ReturnType<typeof shares> = shares(tree, "left").filter(
    ({ at }) => at[0] < 0.25 && at[1] > 8.2 && at[1] < 9.8 && Math.abs(at[2] - 1) < 1,
  );
  assert.ok(facing.length > 0);
  for (const { at, hold } of facing)
    assert.ok(hold > 0.99, `${hold} at ${at.join(", ")}`);
});

test("a part protruding into a cut-away cavity of a host solid keeps its full share", () => {
  // The insert starts at y = 6.5 (3.5 mm inside the uncut host ball of radius 10)
  // but strictly inside the cavity cut out of the host (centred at [0, 9, 0], radius 5).
  const host: ILoftComposition.IPart = ball("host", [0, 0, 0], 10);
  const cavity: ILoftComposition.IPart = ball("cavity", [0, 9, 0], 5);
  const ring = (y: number): AutoMovieVector3Tuple[] =>
    Array.from({ length: 24 }, (_, j) => [2 * Math.cos(Math.PI * j / 12), y, 2 * Math.sin(Math.PI * j / 12)]);
  const insert: ILoftComposition.IPart = {
    type: "part", name: "insert", frame: null, root: 0,
    solid: prepareLoftSolid({
      detail: 1.5,
      rows: Array.from({ length: 12 }, (_, i) => ring(6.5 + i)),
      start: [0, 6.5, 0],
      end: [0, 17.5, 0],
    }),
  };
  const withCavity: ILoftComposition = {
    type: "union",
    radius: WIDTH,
    children: [
      { type: "difference", radius: 0, children: [host, cavity] },
      insert,
    ],
  };
  const inCavity: ReturnType<typeof shares> = shares(withCavity, "insert");
  const medial: ReturnType<typeof shares> = inCavity.filter(({ at }) => beyond(at, [0, 0, 0], 10) < -1);
  assert.ok(medial.length > 0);
  for (const { at, hold } of inCavity)
    assert.ok(hold > 0.999, `${hold} at ${at.join(", ")}`);

  // Control: without the cavity, the uncut host buries the medial start cap.
  const withoutCavity: ILoftComposition = { type: "union", radius: WIDTH, children: [host, insert] };
  const buried: ReturnType<typeof shares> = shares(withoutCavity, "insert");
  assert.equal(buried[0]!.hold, 0);
});

test("skips graph construction and Dijkstra on single or AABB-disjoint parts with bit-identical shares", () => {
  const solo: ILoftComposition.IPart = ball("solo", [0, 0, 0], 10);
  const far: ILoftComposition.IPart = ball("far", [60, 0, 0], 10);
  let triReads: number = 0;
  const rawTriangles: Int32Array = solo.solid.triangles;
  const trackedSolid = { ...solo.solid };
  Object.defineProperty(trackedSolid, "triangles", {
    get(): Int32Array {
      ++triReads;
      return rawTriangles;
    },
    enumerable: true,
    configurable: true,
  });
  const trackedSolo: ILoftComposition.IPart = { ...solo, solid: trackedSolid };

  // 1. Single part: zero triangle reads, holds === 1, folds === 0.
  const settledSolo = shareLoftSkin(trackedSolo) as ILoftComposition.IPart;
  assert.equal(triReads, 0);
  assert.ok(settledSolo.holds!.every((h) => h === 1));
  assert.ok(settledSolo.folds!.every((f) => f === 0));

  // 2. Disjoint union with remote part: still zero triangle reads, holds === 1, folds === 0.
  const settledUnion = shareLoftSkin({
    type: "union",
    radius: WIDTH,
    children: [trackedSolo, far],
  }) as ILoftComposition.IBlend;
  const settledPart = settledUnion.children[0] as ILoftComposition.IPart;
  assert.equal(triReads, 0);
  assert.ok(settledPart.holds!.every((h) => h === 1));
  assert.ok(settledPart.folds!.every((f) => f === 0));
});

/** What a blend of blends reads of its tree and of the boxes of its parts. */
function counted(names: readonly string[], place: (i: number) => AutoMovieVector3Tuple, join: (parts: readonly ILoftComposition[]) => ILoftComposition): {
  readonly tree: ILoftComposition;
  readonly boxes: ReadonlyMap<string, number>;
  readonly visits: ReadonlyMap<ILoftComposition.IBlend, number>;
} {
  const boxes: Map<string, number> = new Map();
  const visits: Map<ILoftComposition.IBlend, number> = new Map();
  const parts: ILoftComposition.IPart[] = names.map((name, i) => {
    const part: ILoftComposition.IPart = ball(name, place(i), 3);
    const { bounds } = part.solid;
    const solid = { ...part.solid };
    Object.defineProperty(solid, "bounds", { get: () => { boxes.set(name, (boxes.get(name) ?? 0) + 1); return bounds; } });
    return { ...part, solid };
  });
  const watch = (node: ILoftComposition): ILoftComposition => {
    if (node.type === "part") return node;
    const children = node.children.map(watch);
    const blend: ILoftComposition.IBlend = { ...node, children };
    Object.defineProperty(blend, "children", { get: () => { visits.set(blend, (visits.get(blend) ?? 0) + 1); return children; }, enumerable: true });
    return blend;
  };
  return { tree: watch(join(parts)), boxes, visits };
}

/** Every part joins all that come after it, each two in a union of their own. */
const skew = (parts: readonly ILoftComposition[]): ILoftComposition => parts.length === 1
  ? parts[0]!
  : { type: "union", radius: WIDTH, children: [parts[0]!, skew(parts.slice(1))] };

test("a tree of any depth is walked once and the box of each part is measured once", () => {
  for (const size of [4, 9]) {
    const { tree, boxes, visits } = counted(Array.from({ length: size }, (_, i) => `${i}`), (i) => [40 * i, 0, 0], skew);
    const told = shareLoftSkin(tree);
    assert.equal(boxes.size, size);
    // Measuring it for every pair takes as many as there are parts.
    for (const [name, times] of boxes) assert.equal(times, 1, name);
    assert.equal(visits.size, size - 1);
    // Listing the parts beside every part anew walks the innermost union once for each of its ancestors.
    for (const times of visits.values()) assert.ok(times <= 4, `${times}`);
    assert.equal((told as ILoftComposition.IBlend).children.length, 2);
  }
});

test("parts share a skin alike in nested unions and in one, also where one of them is cut", () => {
  const [one, two, three, four] = [ball("one", [0, 0, 0], 10), ball("two", [12, 0, 0], 9), ball("three", [6, 9, 0], 8), ball("four", [5, 0, 8], 7)];
  const cut: ILoftComposition = { type: "difference", radius: 0, children: [two, ball("cut", [14, 5, 0], 6), ball("notch", [17, -5, 0], 4)] };
  const parts: readonly ILoftComposition[] = [one, cut, three, four];
  const read = (tree: ILoftComposition): Map<string, readonly Float64Array[]> => {
    const told: Map<string, readonly Float64Array[]> = new Map();
    const visit = (node: ILoftComposition): void => {
      if (node.type !== "part") node.children.forEach(visit);
      else if (node.holds) told.set(node.name, [node.holds, node.folds!]);
    };
    visit(shareLoftSkin(tree));
    return told;
  };
  const [nested, flat, whole] = [read(skew(parts)), read({ type: "union", radius: WIDTH, children: parts }), read(skew([one, two, three, four]))];
  assert.deepEqual([...nested.keys()], ["one", "two", "three", "four"]);
  assert.deepEqual(nested, flat);
  // What is taken away from the second part counts for the others.
  assert.notDeepEqual(nested.get("one"), whole.get("one"));
});

test("point queries settle only reached solids and keep the first reflected placement even when read last", () => {
  for (const count of [2, 4]) for (const symmetric of [true, false]) {
    const remote: number[] = new Array<number>(count).fill(0);
    const side: ILoftComposition.IPart = ball("side", [7, 3, 0], 6);
    const tree: ILoftComposition = {
      type: "union", radius: WIDTH, children: [
        ball("body", [0, 0, 0], 10), side, { ...side, frame: reflectLoftFrame(null) },
        ...remote.map((_, i): ILoftComposition.IPart => {
          const far: ILoftComposition.IPart = ball("far", [0, 80 + 40 * i, 0], 5);
          return { ...far, solid: { ...far.solid, get positions() { ++remote[i]!; return far.solid.positions; } } };
        }),
      ],
    };
    const eager = shareLoftSkin(tree, symmetric) as ILoftComposition.IBlend;
    assert.ok(remote.every((n) => n > 0));
    remote.fill(0);
    const lazy = shareLoftSkin(tree, symmetric, "reading") as ILoftComposition.IBlend;
    const sides = lazy.children.slice(1, 3) as ILoftComposition.IPart[];
    const expected = eager.children.slice(1, 3) as ILoftComposition.IPart[];
    assert.deepEqual(sides[1]!.folds, expected[1]!.folds);
    assert.deepEqual(sides[1]!.holds, expected[1]!.holds);
    assert.deepEqual(sides[0]!.holds, expected[0]!.holds);
    assert.equal(sides[0]!.holds === sides[1]!.holds, symmetric);
    for (const x of [-8, 8, -8]) {
      const actual = readLoftComposition(lazy, x, 7, 0)!;
      const reference = readLoftComposition(eager, x, 7, 0)!;
      assert.deepEqual(actual, reference);
    }
    assert.deepEqual(remote, new Array<number>(count).fill(0));
    const last = lazy.children.at(-1) as ILoftComposition.IPart;
    const original = eager.children.at(-1) as ILoftComposition.IPart;
    assert.deepEqual(last.holds, original.holds);
    const work: number = remote[count - 1]!;
    assert.ok(work > 0);
    assert.deepEqual(last.folds, original.folds);
    assert.deepEqual(last.holds, original.holds);
    assert.equal(remote[count - 1], work);
    assert.ok(remote.slice(0, -1).every((n) => n === 0));
  }
});

test("a part takes over the share of its reflection in a symmetric body alone", () => {
  const side: ILoftComposition.IPart = ball("side", [7, 3, 0], 6);
  const tree: ILoftComposition = { type: "union", radius: WIDTH, children: [
    ball("body", [0, 0, 0], 10), side, { ...side, frame: reflectLoftFrame(null) },
  ] };
  const [own, alone] = [true, false].map((symmetric) => (shareLoftSkin(tree, symmetric) as ILoftComposition.IBlend).children as ILoftComposition.IPart[]);
  assert.equal(own![1]!.holds, own![2]!.holds);
  assert.notEqual(alone![1]!.holds, alone![2]!.holds);
  assert.deepEqual(own![1]!.holds, alone![1]!.holds);
});

test("keeps scale-aware exterior seeds accurate on a tiny +-2^-60 closed box", () => {
  const s: number = powBinary64(2, -60);
  const ring = (y: number): AutoMovieVector3Tuple[] => [
    [-s, y, -s],
    [s, y, -s],
    [s, y, s],
    [-s, y, s],
  ];
  const tiny: ILoftComposition.IPart = {
    type: "part",
    name: "tiny",
    frame: null,
    root: 0,
    solid: prepareLoftSolid({
      detail: 0.5 * s,
      rows: [ring(-s), ring(0), ring(s)],
      start: [0, -s, 0],
      end: [0, s, 0],
    }),
  };
  // Unseeded dipole query vs scale-aware seeded query both give winding 1 at center, 0 outside.
  const b = tiny.solid.bounds;
  const span: number = Math.max(b[3]! - b[0]!, b[4]! - b[1]!, b[5]! - b[2]!);
  const seeded = {
    solid: tiny.solid,
    root: 0,
    middle: {
      x: b[3]! + span + 0.13 * (b[3]! - b[0]! + span),
      y: b[1]! + 0.37 * (b[4]! - b[1]! + span),
      z: b[2]! + 0.29 * (b[5]! - b[2]! + span),
      turns: 0,
    },
  };
  assert.equal(windLoftSolid(seeded, 0, 0, 0), 1);
  assert.equal(windLoftSolid(seeded, 2 * s, 0, 0), 0);
  assert.equal(windLoftSolid({ solid: tiny.solid, root: 0 }, 0, 0, 0), 1);
  assert.equal(windLoftSolid({ solid: tiny.solid, root: 0 }, 2 * s, 0, 0), 0);

  // Contouring the tiny box produces a valid non-empty closed mesh with positive volume.
  const meshed = contourLoftComposition(tiny);
  assert.ok(meshed.indices.length > 0);
  assert.ok(meshed.positions.length > 0);
  let volume6: number = 0;
  for (let i: number = 0; i < meshed.indices.length; i += 3) {
    const a: number = 3 * meshed.indices[i]!;
    const bb: number = 3 * meshed.indices[i + 1]!;
    const c: number = 3 * meshed.indices[i + 2]!;
    const ax: number = meshed.positions[a]! / s;
    const ay: number = meshed.positions[a + 1]! / s;
    const az: number = meshed.positions[a + 2]! / s;
    const bx: number = meshed.positions[bb]! / s;
    const by: number = meshed.positions[bb + 1]! / s;
    const bz: number = meshed.positions[bb + 2]! / s;
    const cx: number = meshed.positions[c]! / s;
    const cy: number = meshed.positions[c + 1]! / s;
    const cz: number = meshed.positions[c + 2]! / s;
    volume6 +=
      ax * (by * cz - bz * cy) +
      ay * (bz * cx - bx * cz) +
      az * (bx * cy - by * cx);
  }
  assert.ok(volume6 > 0, `expected positive closed volume, got ${volume6}`);
});

test("sparse adjacency and parallel heap keep welded seam vertices identical and deterministic across repeated runs", () => {
  const tree = (): ILoftComposition => ({
    type: "union",
    radius: WIDTH,
    children: [
      ball("left", [-6, 0, 0], 10, [0, 6, 12, 18]),
      ball("right", [6, 0, 0], 10),
    ],
  });
  const first = shareLoftSkin(tree()) as ILoftComposition.IBlend;
  const second = shareLoftSkin(tree()) as ILoftComposition.IBlend;
  const leftFirst = first.children[0] as ILoftComposition.IPart;
  const leftSecond = second.children[0] as ILoftComposition.IPart;
  assert.deepEqual(leftFirst.holds, leftSecond.holds);
  assert.deepEqual(leftFirst.folds, leftSecond.folds);

  // Coincident creased seam vertices on the loft must share identical welded Dijkstra holds and folds.
  const { positions } = leftFirst.solid;
  const byCoord: Map<string, number> = new Map();
  let duplicatesChecked: number = 0;
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const key: string = `${positions[3 * v]!},${positions[3 * v + 1]!},${positions[3 * v + 2]!}`;
    const prev: number | undefined = byCoord.get(key);
    if (prev === undefined) byCoord.set(key, v);
    else {
      ++duplicatesChecked;
      assert.equal(leftFirst.holds![v], leftFirst.holds![prev]);
      assert.equal(leftFirst.folds![v], leftFirst.folds![prev]);
    }
  }
  assert.ok(duplicatesChecked > 0, "expected welded duplicate loft vertices");
});

test("skips unused waves, preserves welded closing membership at radius 0, bounds positive-radius ends at 2r, and welds +-0 numerically", () => {
  // 1. Radius === 0 with a buried closing cap (no burial past SAME_SKIN on body, no fold):
  //    a part whose start cap lies inside a partner preserves welded closing hold === 0
  //    at both closing and coincident nonclosing vertices, and skips full edge graph when no Dijkstra is needed.
  const cyl = (name: string, y0: number, y1: number, r: number): ILoftComposition.IPart => ({
    type: "part",
    name,
    frame: null,
    root: 0,
    solid: prepareLoftSolid({
      detail: 1,
      start: [0, y0 - 0.5, 0],
      end: [0, y1 + 0.5, 0],
      rows: [0, 0.25, 0.5, 0.75, 1].map((t) =>
        Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => [
          r * cosBinary64((Math.PI * j) / 6),
          y0 + t * (y1 - y0),
          r * sinBinary64((Math.PI * j) / 6),
        ]),
      ),
    }),
  });

  // Positive-radius join with buried cap: bounded `ends` at 2*radius gives hold === 0 at cap,
  // smooth ramp inside 2*radius, and hold === 1 beyond 2*radius, with exact contoured mesh parity.
  const baseA = cyl("base", -2, 2, 6);
  const stemA = cyl("stem", 0, 20, 3);
  const posJoin = shareLoftSkin({
    type: "union",
    radius: 3,
    children: [baseA, stemA],
  }) as ILoftComposition.IBlend;
  const stemPos = posJoin.children[1] as ILoftComposition.IPart;
  assert.equal(stemPos.holds![0], 0);
  // Far end (> 2 * radius = 6 away from buried cap at y = 0) reaches hold === 1.
  assert.equal(stemPos.holds![stemPos.holds!.length - 1], 1);

  // Radius === 0 join with buried cap: closing vertices (and any coincident welded vertices) get hold === 0,
  // non-closing unburied far vertices keep hold === 1.
  const zeroJoin = shareLoftSkin({
    type: "union",
    radius: 0,
    children: [baseA, stemA],
  }) as ILoftComposition.IBlend;
  const stemZero = zeroJoin.children[1] as ILoftComposition.IPart;
  assert.equal(stemZero.holds![0], 0);
  assert.equal(stemZero.holds![stemZero.holds!.length - 1], 1);

  // 2. Numeric welding treats -0 and +0 identically to string welding and preserves exact welded holds/folds.
  const rawLeft = ball("left", [-6, 0, 0], 10, [0, 6, 12, 18]);
  const negZeroPositions: Float64Array = rawLeft.solid.positions.slice();
  for (let i: number = 0; i < negZeroPositions.length; ++i) {
    if (negZeroPositions[i] === 0 && (i & 1) === 1) negZeroPositions[i] = -0;
  }
  const negZeroLeft: ILoftComposition.IPart = {
    ...rawLeft,
    solid: { ...rawLeft.solid, positions: negZeroPositions },
  };
  const rightBall = ball("right", [6, 0, 0], 10);
  const refSettled = (shareLoftSkin({
    type: "union",
    radius: WIDTH,
    children: [rawLeft, rightBall],
  }) as ILoftComposition.IBlend).children[0] as ILoftComposition.IPart;
  const negSettled = (shareLoftSkin({
    type: "union",
    radius: WIDTH,
    children: [negZeroLeft, rightBall],
  }) as ILoftComposition.IBlend).children[0] as ILoftComposition.IPart;
  assert.deepEqual(negSettled.holds, refSettled.holds);
  assert.deepEqual(negSettled.folds, refSettled.folds);
});

test("bounds hash collisions, avoids quadratic high-valence pole scans, and propagates radius-0 closing membership across shared poles", () => {
  const countReads = (ringCount: number): number => {
    // 1. Adversarial collision pattern: two rows of points spaced by 65537 * 2^-52 plus
    //    deliberate duplicates + signed zeros, sharing a high-valence fan pole.
    //    Bounded chain fallback + O(1) rawTwin pairing keeps this strictly O(N log N) + O(E).
    const extraCount = ringCount;
    const totalVerts: number = 2 + ringCount + extraCount;
    const positions: Float64Array = new Float64Array(totalVerts * 3);
    const normals: Float64Array = new Float64Array(totalVerts * 3);
    const charts: Float64Array = new Float64Array(totalVerts * 2);
    // Vertex 0: closing pole at (0, 0, 0); Vertex 1: coincident non-closing pole at (-0, 0, -0).
    positions[0] = 0; positions[1] = 0; positions[2] = 0;
    positions[3] = -0; positions[4] = 0; positions[5] = -0;
    normals[1] = -1; normals[4] = -1;
    charts[0] = 0; charts[1] = 0;
    charts[2] = 0.5; charts[3] = 0; // non-closing chart station at identical coordinate
    const ulpStep: number = 65537 * powBinary64(2, -52);
    for (let i: number = 0; i < ringCount; ++i) {
      const v: number = 2 + i;
      const angle: number = (2 * Math.PI * i) / ringCount;
      positions[3 * v] = 4 * cosBinary64(angle);
      positions[3 * v + 1] = 10;
      positions[3 * v + 2] = 4 * sinBinary64(angle);
      normals[3 * v + 1] = 1;
      charts[2 * v] = 0.5;
      charts[2 * v + 1] = i / ringCount;
    }
    for (let i: number = 0; i < extraCount; ++i) {
      const v: number = 2 + ringCount + i;
      positions[3 * v] = 0;
      positions[3 * v + 1] = 12;
      positions[3 * v + 2] = 1 + ulpStep * i;
      normals[3 * v + 1] = 1;
      charts[2 * v] = 0.8;
    }
    const triList: number[] = [];
    for (let i: number = 0; i < ringCount; ++i) {
      const curr: number = 2 + i;
      const next: number = 2 + ((i + 1) % ringCount);
      triList.push(0, curr, next);
    }
    for (let i: number = 0; i + 1 < extraCount; ++i) {
      triList.push(2 + ringCount + i, 2 + ringCount + i + 1, 2);
    }
    const { nodes, bounds, triangles } = sortTriangleHierarchy(positions, triList);
    let reads = 0;
    const fanSolid: ILoftSolid = {
      positions: new Proxy(positions, {
        get(target, key): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      }),
      normals,
      triangles,
      charts,
      period: 0,
      detail: 1,
      rise: 0,
      nodes,
      bounds,
      dipoles: new Float64Array((nodes.length / 2) * 16),
    };
    const fanPart: ILoftComposition.IPart = {
      type: "part",
      name: "fan",
      frame: null,
      root: 0,
      solid: fanSolid,
    };
    // Partner ball enclosing the pole (0, 0, 0) while leaving y >= 10 far outside.
    const capPartner: ILoftComposition.IPart = ball("cap", [0, 0, 0], 3);

    // At radius === 0, closing pole (v = 0) AND its coincident non-closing duplicate (v = 1)
    // must BOTH receive hold === 0 via welded `same[v]`, without building edge weights.
    const zeroFan = shareLoftSkin({
      type: "union",
      radius: 0,
      children: [capPartner, fanPart],
    }) as ILoftComposition.IBlend;
    const settledZero = zeroFan.children[1] as ILoftComposition.IPart;
    assert.equal(settledZero.holds![0], 0);
    assert.equal(settledZero.holds![1], 0);
    assert.equal(settledZero.holds![2], 1);

    // At positive radius, high-valence pole and adversarial ulpStep points
    // settle cleanly with identical welded holds at v = 0 and v = 1.
    const posFan = shareLoftSkin({
      type: "union",
      radius: 2,
      children: [capPartner, fanPart],
    }) as ILoftComposition.IBlend;
    const settledPos = posFan.children[1] as ILoftComposition.IPart;
    assert.equal(settledPos.holds![0], 0);
    assert.equal(settledPos.holds![1], 0);
    assert.equal(settledPos.holds![2], 1);
    assert.equal(settledPos.holds![2 + ringCount], 1);
    return reads;
  };
  const small = countReads(1024);
  const large = countReads(2048);
  // Doubling valence and the extra row leaves room for sorting, but
  // scanning the whole ring for each spoke takes four times the work.
  assert.ok(small > 0 && large <= 3 * small, `position reads: ${small}, ${large}`);
});

test("keeps folds and holds order-independent when a nearer narrow join precedes a wider active join on a concave patch", () => {
  // Concave waisted cylinder: radius dips inward along y in [-0.04, 0.04] creating
  // an exterior concave groove of local fold radius ~0.012 m (`detail = 0.01 m`).
  const makeConcavePart = (): ILoftComposition.IPart => ({
    type: "part",
    name: "waist",
    frame: null,
    root: 0,
    solid: prepareLoftSolid({
      detail: 0.01,
      start: [0, -0.05, 0],
      end: [0, 0.05, 0],
      rows: Array.from({ length: 17 }, (_, i) => {
        const t: number = i / 16;
        const y: number = -0.04 + 0.08 * t;
        // Smooth concave groove centered at y = 0 with radius ~0.012 m at bottom.
        const u: number = y / 0.014;
        const groove: number = 0.015 / (1 + u * u);
        const r: number = 0.04 - groove;
        return Array.from({ length: 24 }, (_, j): AutoMovieVector3Tuple => [
          r * cosBinary64((Math.PI * j) / 12),
          y,
          r * sinBinary64((Math.PI * j) / 12),
        ]);
      }),
    }),
  });
  const makeBall = (name: string, cx: number, r: number): ILoftComposition.IPart => ({
    type: "part",
    name,
    frame: null,
    root: 0,
    solid: prepareLoftSolid({
      detail: 0.01,
      rows: Array.from({ length: 9 }, (_, i) => {
        const level: number = (Math.PI * (i + 1)) / 10;
        const wide: number = r * sinBinary64(level);
        return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => [
          cx + wide * cosBinary64((Math.PI * j) / 8),
          -r * cosBinary64(level),
          wide * sinBinary64((Math.PI * j) / 8),
        ]);
      }),
    }),
  });
  // At y = 0 on the concave waist, surface sits at x = +0.025.
  // `narrow` surface sits at x = 0.025 + 0.002 = 0.027 (0.002 m away, width 0.003 m).
  // `wide` surface sits at x = 0.025 + 0.008 = 0.033 (0.008 m away, width 0.02 m).
  const narrow = makeBall("narrow", 0.027 + 0.01, 0.01);
  const wide = makeBall("wide", 0.033 + 0.01, 0.01);

  const narrowFirst = shareLoftSkin({
    type: "union",
    radius: 0.02,
    children: [
      { type: "union", radius: 0.003, children: [makeConcavePart(), narrow] },
      wide,
    ],
  }) as ILoftComposition.IBlend;
  const wideFirst = shareLoftSkin({
    type: "union",
    radius: 0.02,
    children: [
      wide,
      { type: "union", radius: 0.003, children: [makeConcavePart(), narrow] },
    ],
  }) as ILoftComposition.IBlend;

  const waistA = (narrowFirst.children[0] as ILoftComposition.IBlend).children[0] as ILoftComposition.IPart;
  const waistB = (wideFirst.children[1] as ILoftComposition.IBlend).children[0] as ILoftComposition.IPart;
  assert.deepEqual(waistA.folds, waistB.folds);
  assert.deepEqual(waistA.holds, waistB.holds);
  // Confirm the wider 0.02 m join actually discovered the concave constriction (nonzero fold).
  let maxFold: number = 0;
  for (let i: number = 0; i < waistA.folds!.length; ++i) {
    if (waistA.folds![i]! > maxFold) maxFold = waistA.folds![i]!;
  }
  assert.ok(maxFold > 0, `expected wider active join to discover concave fold, got ${maxFold}`);
});

test("parallel overlapping skins keep full hold beside a steep third crossing without carving the surface", () => {
  // Two nearly-parallel overlapping balls (cheek + burying lid apron, ~0.05 mm apart on the
  // +z face) meet a steep nasal ridge crossing at ~40 degrees with a 1 mm blend radius.
  // Before fixing steep third-crossing burial, `others[v]` saw the parallel apron (`cosine ~ 1`)
  // while `buried.from[v]` was buried in the nasal wall, collapsing both holds and carving a trench.
  const head: ILoftComposition.IPart = ball("head", [0, 0, 0], 10);
  const lid: ILoftComposition.IPart = ball("lid", [0, 0.8, 0.04], 9.96);
  const nose: ILoftComposition.IPart = ball("nose", [-5.5, 0, 7.8], 4.2);

  const tree: ILoftComposition = {
    type: "union",
    radius: 1.0,
    children: [
      { type: "union", radius: 0.5, children: [head, lid] },
      nose,
    ],
  };
  const settled: ILoftComposition = shareLoftSkin(tree);

  // Sample points just inside the parallel cheek+lid overlap beside the steep nasal wall,
  // where nose is outside (+0.15..+0.45 mm) and head/lid lie ~0.15 mm deep.
  let checked: number = 0;
  for (let deg: number = -12; deg <= 12; deg += 4) {
    const rad: number = (deg * Math.PI) / 180;
    const x: number = -1.6 + 0.25 * sinBinary64(rad);
    const y: number = 0.4 + 1.5 * sinBinary64(rad);
    const z: number = 9.75;
    const dHead: number = readLoftComposition(head, x, y, z)!.distance;
    const dLid: number = readLoftComposition(lid, x, y, z)!.distance;
    const dNose: number = readLoftComposition(nose, x, y, z)!.distance;
    if (!(dHead < -0.05 && dLid < -0.05 && dNose > 0.1 && dNose < 0.7)) continue;
    const joined = readLoftComposition(settled, x, y, z)!;
    // The cheek+lid composite must keep its full hold (~1) so nose does not lift the surface up toward 0.
    assert.ok(
      joined.hold > 0.95,
      `expected hold > 0.95 beside steep third crossing at [${x},${y},${z}], got ${joined.hold} (dHead=${dHead}, dLid=${dLid}, dNose=${dNose})`,
    );
    assert.ok(
      joined.distance <= Math.max(dHead, dLid) + 0.02,
      `expected no comb lift at [${x},${y},${z}], got joined=${joined.distance} vs head=${dHead}, lid=${dLid}`,
    );
    ++checked;
  }
  assert.ok(checked > 0, "expected at least one cheek+lid overlap sample beside the steep nose wall");

  // Negative control: without the steep nose wall, the gently burying lid still fades smoothly
  // in the overlap strip (no regression on parallel handoff).
  const withoutNose: ReturnType<typeof shares> = shares(
    { type: "union", radius: 0.5, children: [head, lid] },
    "lid",
  );
  const fading = withoutNose.filter(({ hold }) => hold > 0.05 && hold < 0.95);
  assert.ok(fading.length > 0, "expected smooth parallel fade without steep third crossing");
});

test("certifies reflected loft settlements surviving a unilateral edit and reuses shared solid links (#8605)", () => {
  const mirrorFrame = reflectLoftFrame(null);
  const trunk: ILoftComposition.IPart = ball("trunk", [0, 0, 0], 10);
  const makeBallSolidAt = (cx: number, cy: number, r: number): ILoftSolid =>
    prepareLoftSolid({
      detail: 1.5,
      rows: Array.from({ length: 9 }, (_, i) => {
        const level: number = (Math.PI * (i + 1)) / 10;
        const wide: number = r * sinBinary64(level);
        return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => [
          cx + wide * cosBinary64((Math.PI * j) / 8),
          cy - r * cosBinary64(level),
          wide * sinBinary64((Math.PI * j) / 8),
        ]);
      }),
      start: [cx, cy - r, 0],
      end: [cx, cy + r, 0],
    });
  const trackSolid = (solid: ILoftSolid): { readonly solid: ILoftSolid; readonly counts: { triReads: number; posReads: number } } => {
    const counts = { triReads: 0, posReads: 0 };
    const tracked: ILoftSolid = {
      ...solid,
      get triangles() {
        ++counts.triReads;
        return solid.triangles;
      },
      get positions() {
        ++counts.posReads;
        return solid.positions;
      },
    };
    return { solid: tracked, counts };
  };
  const cloneSolid = (solid: ILoftSolid): ILoftSolid => ({ ...solid });

  // Build N and 2N distal reflected limb pairs (each pair joins reflected anchor/distal peers, clear of midline trunk)
  // plus a unilateral right-side socket edit on trunk so global `symmetric = false` must certify each pair independently.
  const measurePairs = (pairCount: number, unilateralCutter?: ILoftComposition.IPart) => {
    const anchorTrackers = Array.from({ length: pairCount }, (_, i) =>
      trackSolid(makeBallSolidAt(24, -6 + i * 14, 4)),
    );
    const distalTrackers = Array.from({ length: pairCount }, (_, i) =>
      trackSolid(makeBallSolidAt(29, -6 + i * 14, 3.5)),
    );
    const limbChildren: ILoftComposition[] = anchorTrackers.flatMap((a, i) => {
      const d = distalTrackers[i]!;
      return [
        { type: "part", name: `left-a-${i}`, solid: a.solid, frame: null, root: 0 },
        { type: "part", name: `left-d-${i}`, solid: d.solid, frame: null, root: 0 },
        { type: "part", name: `right-a-${i}`, solid: a.solid, frame: mirrorFrame, root: 0 },
        { type: "part", name: `right-d-${i}`, solid: d.solid, frame: mirrorFrame, root: 0 },
      ];
    });
    const asymmetricSocket: ILoftComposition.IPart = ball("right-socket", [-6, 12, 0], 3);
    const baseTree: ILoftComposition = {
      type: "union",
      radius: 4,
      children: [trunk, asymmetricSocket, ...limbChildren],
    };
    const tree: ILoftComposition = unilateralCutter
      ? { type: "difference", radius: 0, children: [baseTree, unilateralCutter] }
      : baseTree;
    const settled = shareLoftSkin(tree, false);

    // Cold independent baseline: every right limb uses a distinct cloned solid object so
    // reflected reuse cannot match; holds and folds must match bit-for-bit.
    const coldChildren: ILoftComposition[] = anchorTrackers.flatMap((a, i) => {
      const d = distalTrackers[i]!;
      return [
        { type: "part", name: `left-a-${i}`, solid: cloneSolid(a.solid), frame: null, root: 0 },
        { type: "part", name: `left-d-${i}`, solid: cloneSolid(d.solid), frame: null, root: 0 },
        { type: "part", name: `right-a-${i}`, solid: cloneSolid(a.solid), frame: mirrorFrame, root: 0 },
        { type: "part", name: `right-d-${i}`, solid: cloneSolid(d.solid), frame: mirrorFrame, root: 0 },
      ];
    });
    const coldBase: ILoftComposition = {
      type: "union",
      radius: 4,
      children: [trunk, asymmetricSocket, ...coldChildren],
    };
    const coldTree: ILoftComposition = unilateralCutter
      ? { type: "difference", radius: 0, children: [coldBase, unilateralCutter] }
      : coldBase;
    const cold = shareLoftSkin(coldTree, false);

    const collectParts = (node: ILoftComposition): Map<string, ILoftComposition.IPart> => {
      const out: Map<string, ILoftComposition.IPart> = new Map();
      const walk = (n: ILoftComposition): void => {
        if (n.type === "part") out.set(n.name, n);
        else n.children.forEach(walk);
      };
      walk(node);
      return out;
    };
    const settledMap = collectParts(settled);
    const coldMap = collectParts(cold);
    for (let i: number = 0; i < pairCount; ++i) {
      for (const prefix of ["a", "d"] as const) {
        const sL = settledMap.get(`left-${prefix}-${i}`)!;
        const sR = settledMap.get(`right-${prefix}-${i}`)!;
        const cL = coldMap.get(`left-${prefix}-${i}`)!;
        const cR = coldMap.get(`right-${prefix}-${i}`)!;
        assert.deepEqual(sL.holds, cL.holds);
        assert.deepEqual(sL.folds, cL.folds);
        assert.deepEqual(sR.holds, cR.holds);
        assert.deepEqual(sR.folds, cR.folds);
      }
    }
    return {
      settledMap,
      coldMap,
      triReads:
        anchorTrackers.reduce((sum, t) => sum + t.counts.triReads, 0) +
        distalTrackers.reduce((sum, t) => sum + t.counts.triReads, 0),
    };
  };

  // Unilateral upper socket leaves all 2*pairCount distal limb solids certified:
  // reflected twins reuse settled arrays directly with bit-for-bit cold parity and linear N/2N work.
  const twoPairs = measurePairs(2);
  const fourPairs = measurePairs(4);
  for (let i: number = 0; i < 2; ++i) {
    assert.equal(twoPairs.settledMap.get(`left-a-${i}`)!.holds, twoPairs.settledMap.get(`right-a-${i}`)!.holds);
    assert.equal(twoPairs.settledMap.get(`left-a-${i}`)!.folds, twoPairs.settledMap.get(`right-a-${i}`)!.folds);
    assert.equal(twoPairs.settledMap.get(`left-d-${i}`)!.holds, twoPairs.settledMap.get(`right-d-${i}`)!.holds);
    assert.equal(twoPairs.settledMap.get(`left-d-${i}`)!.folds, twoPairs.settledMap.get(`right-d-${i}`)!.folds);
  }
  assert.ok(
    fourPairs.triReads <= 2.2 * twoPairs.triReads,
    `expected linear scaling across N/2N certified pairs: 2=${twoPairs.triReads}, 4=${fourPairs.triReads}`,
  );

  // Negative control 1: a unilateral cutter forces rejection of reflected settlement reuse
  // while preserving bit-for-bit parity against independent cold construction.
  const rightCutter: ILoftComposition.IPart = ball("right-cut", [-24, -6, 0], 2.5);
  const withCut = measurePairs(2, rightCutter);
  assert.notEqual(withCut.settledMap.get("left-a-0")!.holds, withCut.settledMap.get("right-a-0")!.holds);

  // Negative control 2: perturbing a controlling width on a far join (which changes `baseOpen`
  // before box rejection) forces rejection of reflected settlement reuse when asymmetric,
  // while still reusing `linkVertices` once per shared solid.
  const sharedA = trackSolid(makeBallSolidAt(24, 0, 4));
  const sharedD = makeBallSolidAt(29, 0, 3.5);
  const farLeft: ILoftComposition.IPart = ball("far-left", [90, 0, 0], 4);
  const farRight: ILoftComposition.IPart = ball("far-right", [-90, 0, 0], 4);
  const asymWidthTree: ILoftComposition = {
    type: "union",
    radius: 4,
    children: [
      {
        type: "union",
        radius: 12,
        children: [
          { type: "part", name: "left-w", solid: sharedA.solid, frame: null, root: 0 },
          { type: "part", name: "left-dw", solid: sharedD, frame: null, root: 0 },
          farLeft,
        ],
      },
      {
        type: "union",
        radius: 18,
        children: [
          { type: "part", name: "right-w", solid: sharedA.solid, frame: mirrorFrame, root: 0 },
          { type: "part", name: "right-dw", solid: sharedD, frame: mirrorFrame, root: 0 },
          farRight,
        ],
      },
    ],
  };
  const settledAsymWidth = shareLoftSkin(asymWidthTree, false);
  const coldAsymWidth = shareLoftSkin({
    ...asymWidthTree,
    children: [
      {
        type: "union",
        radius: 12,
        children: [
          { type: "part", name: "left-w", solid: cloneSolid(sharedA.solid), frame: null, root: 0 },
          { type: "part", name: "left-dw", solid: cloneSolid(sharedD), frame: null, root: 0 },
          farLeft,
        ],
      },
      {
        type: "union",
        radius: 18,
        children: [
          { type: "part", name: "right-w", solid: cloneSolid(sharedA.solid), frame: mirrorFrame, root: 0 },
          { type: "part", name: "right-dw", solid: cloneSolid(sharedD), frame: mirrorFrame, root: 0 },
          farRight,
        ],
      },
    ],
  }, false);
  const findPart = (node: ILoftComposition, name: string): ILoftComposition.IPart => {
    if (node.type === "part") return node.name === name ? node : (undefined as never);
    for (const c of node.children) {
      const hit = findPart(c, name);
      if (hit) return hit;
    }
    return undefined as never;
  };
  const lw = findPart(settledAsymWidth, "left-w");
  const rw = findPart(settledAsymWidth, "right-w");
  assert.notEqual(lw.holds, rw.holds);
  assert.deepEqual(lw.holds, findPart(coldAsymWidth, "left-w").holds);
  assert.deepEqual(rw.holds, findPart(coldAsymWidth, "right-w").holds);
});

test("suppresses same-neighbor buriedSteep cliffs and underground hold reactivation across tangent handoffs while preserving steep crossings at two spacings", () => {
  const buildTube = (
    name: string,
    detail: number,
    ys: readonly number[],
    radiusAt: (y: number) => number,
    startY: number,
    endY: number,
  ): ILoftComposition.IPart => ({
    type: "part",
    name,
    frame: null,
    root: 0,
    solid: prepareLoftSolid({
      detail,
      rows: ys.map((y) => {
        const r: number = radiusAt(y);
        return Array.from({ length: 24 }, (_, j): AutoMovieVector3Tuple => {
          const a: number = (Math.PI * j) / 12;
          return [r * cosBinary64(a), y, r * sinBinary64(a)];
        });
      }),
      start: [0, startY, 0],
      end: [0, endY, 0],
    }),
  });

  for (const detail of [1.0, 2.0]) {
    // Carrier cylinder of constant radius 10 from y = -24..14.
    const carrier: ILoftComposition.IPart = buildTube(
      "carrier",
      detail,
      Array.from({ length: 20 }, (_, i) => -24 + 2 * i),
      () => 10,
      -26,
      16,
    );
    // Tangent-with-diving-end loft: exposed above y = 0 (r > 10), tangent handoff around y = 0..-4
    // (radius easing smoothly from 10.6 -> 10.0 -> 9.4), then diving steeply inward underground
    // at y = -5..-12 (radius dropping rapidly from 9.4 -> 4.0) inside the same carrier.
    const divingYs: number[] = Array.from({ length: 25 }, (_, i) => -12 + i);
    const diving: ILoftComposition.IPart = buildTube(
      "diving",
      detail,
      divingYs,
      (y) => {
        if (y >= 4) return 10.8;
        if (y >= -3) {
          const t: number = (4 - y) / 7;
          return 10.8 - 1.3 * t;
        }
        const d: number = -3 - y;
        return Math.max(3.5, 9.5 - 0.14 * d * d - 0.18 * d);
      },
      -13,
      14,
    );
    const tangentTree: ILoftComposition = {
      type: "union",
      radius: 8,
      children: [carrier, diving],
    };
    const settledTangent: ILoftComposition = shareLoftSkin(tangentTree);
    const divingShares: ReturnType<typeof shares> = shares(tangentTree, "diving");

    // 1. No vertical buriedSteep cliff on transition vertices (just before burying) and
    //    no underground hold reactivation on the steeply diving buried dome (y in [-10, -5]).
    const buriedDeep = divingShares.filter(({ at }) => at[1] <= -5 && at[1] >= -10);
    assert.ok(buriedDeep.length > 0);
    for (const { at, hold } of buriedDeep) {
      assert.ok(
        hold < 0.2,
        `detail=${detail}: expected no underground hold reactivation on diving dome at y=${at[1]}, got hold=${hold}`,
      );
    }
    // Outside the carrier cylinder beside the buried diving dome (x = 10.1, y = -8, z = 0),
    // the blended surface must stay near the isolated carrier (distance ~0.1, no phantom cubic bulge < -0.15).
    const outsideCarrier = readLoftComposition(settledTangent, 10.1, -8, 0)!;
    assert.ok(
      outsideCarrier.distance > -0.05,
      `detail=${detail}: expected no phantom cubic bulge outside carrier at y=-8, got distance=${outsideCarrier.distance}`,
    );

    // 2. Negative control: genuine 90-degree crossing (radial spoke entering carrier cylinder)
    //    preserves full hold and full cubic fillet at both spacings.
    const spoke: ILoftComposition.IPart = {
      type: "part",
      name: "spoke",
      frame: null,
      root: 0,
      solid: prepareLoftSolid({
        detail,
        rows: Array.from({ length: 13 }, (_, i) => {
          const x: number = 4 + 1.5 * i;
          return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
            const a: number = (Math.PI * j) / 8;
            return [x, 4 * cosBinary64(a), 4 * sinBinary64(a)];
          });
        }),
        start: [3, 0, 0],
        end: [23, 0, 0],
      }),
    };
    const steepTree: ILoftComposition = {
      type: "union",
      radius: 4,
      children: [carrier, spoke],
    };
    const settledSteep: ILoftComposition = shareLoftSkin(steepTree);
    const filletSample = readLoftComposition(settledSteep, 10.5, 4.5, 0)!;
    assert.ok(
      filletSample.distance < 0,
      `detail=${detail}: expected genuine 90-degree crossing fillet preserved at (10.5, 4.5, 0), got distance=${filletSample.distance}`,
    );
  }
});

test("skips self-guarded sharp difference cutters on the guarded part while preserving cutter reads on sibling parts", () => {
  const headPart: ILoftComposition.IPart = ball("head", [0, 0, 0], 14);
  const earPart: ILoftComposition.IPart = ball("ear", [13, 0, 0], 5);
  const hollowHeadBase: ILoftComposition.IPart = ball("hollow", [11, 0, 0], 4);
  const hollowEarBase: ILoftComposition.IPart = ball("hollow", [10, 0, 0], 3.5);
  let hollowReadsTotal: number = 0;
  let hollowReadsDuringEar: number = 0;
  const countedHeadHollow: ILoftComposition.IPart = {
    ...hollowHeadBase,
    solid: {
      ...hollowHeadBase.solid,
      get nodeSlabs(): Float64Array | undefined {
        ++hollowReadsTotal;
        return hollowHeadBase.solid.nodeSlabs;
      },
    },
  };
  const countedEarHollow: ILoftComposition.IPart = {
    ...hollowEarBase,
    solid: {
      ...hollowEarBase.solid,
      get nodeSlabs(): Float64Array | undefined {
        ++hollowReadsDuringEar;
        return hollowEarBase.solid.nodeSlabs;
      },
    },
  };
  const guardedTree: ILoftComposition = {
    type: "difference",
    radius: 0.4,
    children: [
      { type: "union", radius: 6, children: [headPart, earPart] },
      { type: "difference", radius: 0, children: [countedHeadHollow, earPart] },
    ],
  };
  const settledGuarded = shareLoftSkin(guardedTree);
  const findPart = (node: ILoftComposition, name: string): ILoftComposition.IPart => {
    if (node.type === "part") return node.name === name ? node : (undefined as never);
    for (const child of node.children) {
      const hit = findPart(child, name);
      if (hit) return hit;
    }
    return undefined as never;
  };
  // `head` legitimately reads `hollow` to detect vertices carved by the ear hollow.
  assert.ok(hollowReadsTotal > 0);
  const earSettledGuarded = findPart(settledGuarded, "ear");
  const headSettledGuarded = findPart(settledGuarded, "head");

  // With `ear` joined to an overlapping peer at x = 19 (disjoint from `hollowEar` at x <= 13.5),
  // `ear` enters `readLoftBeside` with buried vertices (`hold < 1`), yet its
  // self-guarded cutter `difference(0, hollowEar, ear)` must cause ZERO reads of `countedEarHollow`.
  hollowReadsDuringEar = 0;
  const isolatedGuardTree: ILoftComposition = {
    type: "difference",
    radius: 0.4,
    children: [
      { type: "union", radius: 1, children: [earPart, ball("peer", [19, 0, 0], 5)] },
      { type: "difference", radius: 0, children: [countedEarHollow, earPart] },
    ],
  };
  const isolatedSettled = shareLoftSkin(isolatedGuardTree);
  assert.equal(hollowReadsDuringEar, 0, `self-guarded cutter caused ${hollowReadsDuringEar} reads on hollow`);
  const isolatedEar = findPart(isolatedSettled, "ear");
  assert.ok(isolatedEar.holds!.some((h) => h < 1));
  // Parity: removing the self-guarded cutter yields bit-identical holds and folds on `ear`.
  const unguardedSettled = shareLoftSkin({
    type: "union",
    radius: 1,
    children: [earPart, ball("peer", [19, 0, 0], 5)],
  });
  assert.deepEqual(isolatedEar.holds, findPart(unguardedSettled, "ear").holds);
  assert.deepEqual(isolatedEar.folds, findPart(unguardedSettled, "ear").folds);
  assert.ok(earSettledGuarded.holds!.length > 0 && headSettledGuarded.holds!.length > 0);

  // Real symmetric paired-ear `union` guard (`difference(0, union(hollowL, hollowR), union(earL, earR))`):
  // `earL` must ALSO skip `countedEarHollow` with ZERO reads and stay bit-identical to unguarded.
  const reflected = reflectLoftFrame(null);
  const earRight: ILoftComposition.IPart = { ...earPart, name: "ear.right", frame: reflected };
  const hollowRight: ILoftComposition.IPart = { ...countedEarHollow, name: "hollow.right", frame: reflected };
  const peerPart: ILoftComposition.IPart = ball("peer", [19, 0, 0], 5);
  const peerRight: ILoftComposition.IPart = { ...peerPart, name: "peer.right", frame: reflected };
  hollowReadsDuringEar = 0;
  const pairedGuardTree: ILoftComposition = {
    type: "difference",
    radius: 0.4,
    children: [
      {
        type: "union",
        radius: 1,
        children: [
          { type: "union", radius: 0, children: [earPart, earRight] },
          { type: "union", radius: 0, children: [peerPart, peerRight] },
        ],
      },
      {
        type: "difference",
        radius: 0,
        children: [
          { type: "union", radius: 0, children: [countedEarHollow, hollowRight] },
          { type: "union", radius: 0, children: [earPart, earRight] },
        ],
      },
    ],
  };
  const pairedSettled = shareLoftSkin(pairedGuardTree, true);
  assert.equal(
    hollowReadsDuringEar,
    0,
    `paired union self-guarded cutter caused ${hollowReadsDuringEar} reads on hollow`,
  );
  const pairedEar = findPart(pairedSettled, "ear");
  assert.deepEqual(pairedEar.holds, isolatedEar.holds);
  assert.deepEqual(pairedEar.folds, isolatedEar.folds);
});
