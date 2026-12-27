import { AutoMovieGeometryMeshExtract } from "./AutoMovieGeometryMeshExtract";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieMeshSectionCut,
  IAutoMovieMillimeterMesh,
} from "@automovie/interface";

test("upright cuts use referenced height, all three owners and independent returned contours", (): void => {
  const positions: number[] = [
    0, 2, 0, 1, 2, 0, 0, 2, 1, 0, 4, 0,
    2, 1, 0, 3, 3, 1, 2, 5, 0, 0, 99, 0,
  ];
  const shell: number[] = [0, 1, 3, 1, 2, 3, 2, 0, 3, 0, 2, 1];
  const indices: number[] = [...shell, 4, 5, 6];
  const coordinates: number[] = [0, 0, 0, 0, 0, 0, 1, 1].flatMap((owner) => [owner, 0, 0]);
  const reader = AutoMovieGeometryMeshExtract.prepareUpright({
    positions, indices, coordinates, owners: ["shell", "tab"],
  }, (owner) => owner === "shell");
  assert.equal(reader.floor, 1000);
  assert.equal(reader.crown, 5000);
  const frame: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 1000, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  };
  const scaled: number[] = positions.map((value) => value * 1000);
  const all = AutoMovieGeometryMeshExtract.outline({ positions: scaled, indices }, frame, [2000], 1)[0]!;
  const part = AutoMovieGeometryMeshExtract.outline({ positions: scaled, indices: shell }, frame, [2000], 1)[0]!;
  positions.fill(0);
  indices.fill(0);
  coordinates.fill(0);
  assert.deepEqual(reader.cut(2000, false), all);
  const selected: IAutoMovieMeshSectionCut = reader.cut(2000, true);
  assert.deepEqual(selected, part);
  assert.equal(selected.outer.length, 1);
  assert.ok(all.count > selected.count);
  selected.flags.push("modified");
  selected.loops.length = 0;
  assert.deepEqual(reader.cut(2000, true), part);
  assert.equal(reader.cut(4001, false).count, 0);
  assert.deepEqual(reader.cut(2000, false), all);
  // The cut at 3 m halves the shell's legs of one metre and passes the tab's corner
  // at 3 m along X and 1 m along Z.
  for (const [chosen, expected] of [[true, [500, 500]], [false, [1000, 3000]]] as const)
    reader.cut(2000, chosen, [[1, 0], [0, 1]]).extremes!.forEach(({ reach }, i) =>
      assert.ok(nclose(reach, expected[i]!, 1e-9), `${chosen} ${i}: ${reach}`));
  assert.deepEqual(reader.cut(2000, true), part);
});

/** A wall one metre high over a plan of corners in metres, one quad for each step. */
function wallOver(plan: readonly (readonly [number, number])[]): { positions: number[]; indices: number[] } {
  return {
    positions: plan.flatMap(([x, z]) => [x, 0, z, x, 1, z]),
    indices: plan.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]),
  };
}

/** Area inside a closed run of points. */
function areaOf(points: readonly (readonly [number, number])[]): number {
  return Math.abs(points.reduce((sum, [a, b], i) => {
    const [c, d] = points[(i + 1) % points.length]!;
    return sum + (a * d - b * c) / 2;
  }, 0));
}

test("a cut closes a gap in a shell only up to the length it is asked to", (): void => {
  // A square tube of 100 mm whose front wall leaves a slit of 20 mm.
  const reader = AutoMovieGeometryMeshExtract.prepareUpright(
    wallOver([[0.06, 0], [0.1, 0], [0.1, 0.1], [0, 0.1], [0, 0], [0.04, 0]]));
  const open: IAutoMovieMeshSectionCut = reader.cut(300, false);
  assert.deepEqual(open.outer, []);
  assert.ok(open.flags.includes("unclosed: 1 chains left open"));
  const closed: IAutoMovieMeshSectionCut = reader.cut(300, false, [], 25);
  assert.equal(closed.outer.length, 1);
  assert.ok(nclose(areaOf(closed.outer[0]!.points), 10_000, 1e-6));
  assert.ok(closed.flags.includes("bridged: 20.000 mm"));
  assert.deepEqual(closed.loops, open.loops, "the chains themselves stay as they were cut");
  const short: IAutoMovieMeshSectionCut = reader.cut(300, false, [], 15);
  assert.deepEqual(short.outer, []);
  assert.ok(short.flags.includes("unclosed: 1 chains left open past the 15 mm bridge"));
  assert.deepEqual(reader.cut(300, false), open);
});

test("a cut joins ends that lie on one point of a mesh whose corners are not shared", (): void => {
  // The first and the last corner are the same place, once rounded the other way.
  const seam: number = 0.1 + 0.2;
  assert.notEqual(seam, 0.3);
  const cut: IAutoMovieMeshSectionCut = AutoMovieGeometryMeshExtract.prepareUpright(
    wallOver([[0.3, 0], [0.5, 0], [0.5, 0.5], [0, 0.5], [0, 0], [seam, 0]])).cut(300, false);
  assert.equal(cut.outer.length, 1);
  assert.equal(cut.outer[0]!.points.length, cut.count - 1, "the shared corner is told once");
  assert.ok(nclose(areaOf(cut.outer[0]!.points), 250_000, 1e-6));
  assert.ok(!cut.flags.some((flag) => flag.startsWith("bridged") || flag.startsWith("unclosed")));
});

test("outline traces closed and open sections and flags what leaves its neighbours", (): void => {
  const positions: number[] = [];
  for (let c: number = 0; c < 8; c++)
    positions.push((c & 1) * 10, ((c >> 1) & 1) * 10, ((c >> 2) & 1) * 10);
  const cube: IAutoMovieMillimeterMesh = {
    positions,
    indices: [
      0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
      4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
    ],
  };
  const world: Parameters<typeof AutoMovieGeometryMeshExtract.outline>[1] = {
    origin: [0, 0, 0],
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  };
  const cuts: IAutoMovieMeshSectionCut[] = AutoMovieGeometryMeshExtract.outline(
    cube,
    world,
    [5],
    2,
    { directions: [[1, 0], [0, 1], [-1, 0], [0, -1], [Math.SQRT1_2, Math.SQRT1_2]] },
  );
  assert.deepStrictEqual(cuts.length, 1, "stations");
  const cut: IAutoMovieMeshSectionCut = cuts[0]!;
  assert.deepStrictEqual(cut.station, 5, "station");
  assert.deepStrictEqual(cut.count, 8, "crossings");
  assert.deepStrictEqual(cut.loops.length, 1, "one loop");
  assert.deepStrictEqual(cut.loops[0]!.points.length, 8, "loop points");
  assert.deepStrictEqual(cut.loops[0]!.closed, true, "closed");
  assert.deepStrictEqual(cut.outer, cut.loops, "outer boundary");
  assert.deepStrictEqual(cut.flags, [], "no flags");
  assert.deepStrictEqual(cut.extremes![0]!.reach, 10, "+a");
  assert.deepStrictEqual(cut.extremes![1]!.reach, 10, "+b");
  // Opposite directions can project precisely onto either signed zero.
  assert.ok(cut.extremes![2]!.reach === 0, "-a");
  assert.ok(cut.extremes![3]!.reach === 0, "-b");
  assert(nclose(cut.extremes![4]!.reach, 10 * Math.SQRT2, 1e-12), "+a+b");

  const triangle: IAutoMovieMillimeterMesh = {
    positions: [0, 0, 0, 10, 0, 0, 0, 10, 10],
    indices: [0, 1, 2],
  };
  const open: IAutoMovieMeshSectionCut[] = AutoMovieGeometryMeshExtract.outline(
    triangle,
    world,
    [5],
    2,
  );
  assert.deepStrictEqual(
    open[0]!.flags.some((flag: string): boolean => flag.startsWith("open:")),
    true,
    "open flag",
  );

  const prepared: ReturnType<typeof AutoMovieGeometryMeshExtract.prepareOutline> =
    AutoMovieGeometryMeshExtract.prepareOutline(triangle, world, 2);
  const batch: IAutoMovieMeshSectionCut[] = prepared([1, 2, 9], { directions: [[0, 1]], jump: 0.5 });
  const isolated: IAutoMovieMeshSectionCut = prepared([2])[0]!;
  assert.deepStrictEqual(
    isolated.flags,
    [
      "open: 2 dangling crossings in 1 broken chains",
      "unclosed: 1 chains left open",
    ],
    "triangle cut flags",
  );
  assert.deepStrictEqual(
    batch[1]!.flags.filter(
      (flag: string): boolean => !flag.startsWith("jump "),
    ),
    isolated.flags,
    "batched cut flags",
  );
  assert(batch[1]!.flags.includes("jump 0,1: -3.000 mm"), "batched jump");
});

test("prepareAlong cuts across the second of its axes", (): void => {
  // A box of 2 m by 1 m by 1 m, cut along +X.
  const boxPositions: number[] = [];
  for (let c: number = 0; c < 8; ++c)
    boxPositions.push((c & 1) * 2, (c >> 1) & 1, (c >> 2) & 1);
  const boxIndices: number[] = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
    4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ];
  const alongX = AutoMovieGeometryMeshExtract.prepareAlong(
    { positions: boxPositions, indices: boxIndices },
    [
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, -1],
    ],
  );
  assert.equal(alongX.floor, 0);
  assert.equal(alongX.crown, 2000);
  const midCut: IAutoMovieMeshSectionCut = alongX.cut(1000, false);
  assert.equal(midCut.outer.length, 1);
  assert.ok(nclose(areaOf(midCut.outer[0]!.points), 1_000_000, 1e-3));
});
