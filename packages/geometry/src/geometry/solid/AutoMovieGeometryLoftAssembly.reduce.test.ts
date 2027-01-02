import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryLoftAssembly } from "./AutoMovieGeometryLoftAssembly";

const { cos, sin } = AutoMovieGeometryMath;

const SKETCHES: number = 21;
const POINTS: number = 24;

/** A drop with a keel at its first point, which widens as a cone from its middle sketch on. */
const drop: AutoMovieGeometryLoftAssembly.ISketch = {
  detail: 1, start: [10, -3, 0], end: [14, 63, 0], corners: [0],
  turns: [{ row: 10, points: Array.from({ length: POINTS }, (_, j) => j) }],
  rows: Array.from({ length: SKETCHES }, (_, i) => Array.from({ length: POINTS }, (__, j): AutoMovieVector3Tuple => {
    const turn: number = 2 * Math.PI * j / POINTS;
    const far: number = (12 + Math.max(0, 3 * (i - 10)) / 6) * (1 - 0.3 * sin(turn / 2));
    return [far * cos(turn), 3 * i, far * sin(turn)];
  })),
};

/** A thick ring whose section grows and shrinks once. */
const ring: AutoMovieGeometryLoftAssembly.ISketch = {
  detail: 1,
  rows: Array.from({ length: SKETCHES }, (_, i) => Array.from({ length: POINTS }, (__, j): AutoMovieVector3Tuple => {
    const [way, turn]: [number, number] = [2 * Math.PI * i / SKETCHES, 2 * Math.PI * j / POINTS];
    const far: number = 30 + (8 + 2 * sin(way)) * cos(turn);
    return [far * cos(way), (8 + 2 * sin(way)) * sin(turn), far * sin(way)];
  })),
};

/** The drawing that a reduction leaves. */
const redraw = (sketch: AutoMovieGeometryLoftAssembly.ISketch, { rows, points, places }: ReturnType<typeof AutoMovieGeometryLoftAssembly.reduce>, detail: number): AutoMovieGeometryLoftAssembly.ISketch => ({
  ...sketch, detail, rows: places,
  ...(sketch.corners && { corners: sketch.corners.map((j) => points.indexOf(j)) }),
  ...(sketch.turns && {
    turns: sketch.turns.map((turn) => ({ row: rows.indexOf(turn.row), points: turn.points.map((j) => points.indexOf(j)) })),
  }),
});

test("the loft through what stays passes every point of the drawing within twice the tolerance, also over a corner, a turn or a ring", () => {
  const [tolerance, detail]: [number, number] = [0.2, 0.2];
  for (const sketch of [drop, ring]) {
    const kept = AutoMovieGeometryLoftAssembly.reduce(sketch, tolerance);
    assert.ok(kept.rows.length < SKETCHES);
    for (const { row, points } of sketch.turns ?? []) {
      assert.ok(kept.rows.includes(row));
      for (const j of points) assert.ok(kept.points.includes(j));
    }
    if (!sketch.turns) assert.ok(kept.points.length < POINTS);
    for (const j of sketch.corners ?? []) assert.ok(kept.points.includes(j));
    // A reading misses the loft by one detail at most.
    const read = AutoMovieGeometryLoftAssembly.prepareDistance(redraw(sketch, kept, detail));
    for (const at of sketch.rows.flat()) assert.ok(Math.abs(read(at)) <= 2 * tolerance + detail, `${read(at)} at ${at}`);
  }
});

/** A thin ring of radius 30 whose sketches stand at the given degrees round it. */
const hoop = (degrees: readonly number[]): AutoMovieGeometryLoftAssembly.ISketch => ({
  detail: 0.1,
  rows: degrees.map((degree) => Array.from({ length: POINTS }, (_, j): AutoMovieVector3Tuple => {
    const [way, turn]: [number, number] = [Math.PI * degree / 180, 2 * Math.PI * j / POINTS];
    const far: number = 30 + 3 * cos(turn);
    return [far * cos(way), 3 * sin(turn), far * sin(way)];
  })),
});

test("where the loft breaks at a turn, less is dropped than the smooth curves allow, and nothing where no share of the tolerance holds", () => {
  const tolerance: number = 0.18;
  const every: number[] = Array.from({ length: POINTS }, (_, j) => j);
  // A smooth pass may drop the second sketch. Check the actual turned
  // surface separately because adjacent sketches no longer set its bend.
  for (const [degrees, dropped] of [
    // Without the second sketch the first arc spans 60 degrees. The curves miss it by 0.1, so an eighth of the
    // tolerance keeps it. The fourth and the fifth sketch stand so close that one of them goes at any share.
    [[0, 20, 60, 120, 123, 180, 240, 285], 1],
    // With 40 degrees the smooth curves can omit it even at the smallest share.
    [[0, 13, 40, 80, 120, 160, 200, 240, 280, 320], 0],
  ] as const) {
    const smooth: AutoMovieGeometryLoftAssembly.ISketch = hoop(degrees);
    const single = { ...smooth, turns: [{ row: 0, points: every }] };
    const reduced = AutoMovieGeometryLoftAssembly.reduce(single, tolerance);
    const oneTurn = AutoMovieGeometryLoftAssembly.prepareDistance(redraw(single, reduced, single.detail));
    for (const at of single.rows.flat()) assert.ok(Math.abs(oneTurn(at)) <= 2 * tolerance + single.detail);
    // Break both ends of the arc. Removing its sole intermediate sketch
    // leaves only a straight chord, independent of either adjoining arc.
    const broken: AutoMovieGeometryLoftAssembly.ISketch = {
      ...smooth, turns: [{ row: 0, points: every }, { row: 2, points: every }],
    };
    // The same passes leave the second sketch out where the loft does not break.
    assert.ok(!AutoMovieGeometryLoftAssembly.reduce(smooth, tolerance, { pinned: every }).rows.includes(1));
    const half = Math.PI * degrees[2] / 360;
    const offset = Math.PI * degrees[1] / 180 - half;
    // Even the outermost chord ends at radius 33 projected onto the bisector.
    assert.ok(33 * (cos(offset) - cos(half)) > 2 * tolerance + broken.detail);
    const without = AutoMovieGeometryLoftAssembly.prepareDistance({
      ...broken, rows: broken.rows.filter((_, i) => i !== 1),
      turns: [{ row: 0, points: every }, { row: 1, points: every }],
    });
    const distances = broken.rows[1]!.map((at) => Math.abs(without(at)));
    assert.ok(distances.some((distance) => distance > 2 * tolerance + broken.detail),
      JSON.stringify({ degrees, distances, detail: broken.detail, tolerance }));

    const kept = AutoMovieGeometryLoftAssembly.reduce(broken, tolerance);
    assert.ok(kept.rows.includes(1));
    assert.deepEqual(kept.points, every);
    assert.equal(kept.rows.length, degrees.length - dropped);
    if (dropped === 0) assert.deepEqual(kept.places, broken.rows);
    const read = AutoMovieGeometryLoftAssembly.prepareDistance(redraw(broken, kept, broken.detail));
    for (const at of broken.rows.flat()) assert.ok(Math.abs(read(at)) <= 2 * tolerance + broken.detail, `${read(at)} at ${at}`);
  }
});

test("an even number of reflected sketches goes in pairs, also the two in the middle", () => {
  const count: number = 12;
  const tube: AutoMovieGeometryLoftAssembly.ISketch = {
    detail: 1, start: [0, -3, 0], end: [0, 36, 0],
    rows: Array.from({ length: count }, (_, i) => Array.from({ length: POINTS }, (__, j): AutoMovieVector3Tuple =>
      [12 * cos(2 * Math.PI * j / POINTS), 3 * i, 12 * sin(2 * Math.PI * j / POINTS)])),
  };
  const { rows } = AutoMovieGeometryLoftAssembly.reduce(tube, 0.2, { mirror: "rows" });
  for (const r of rows) assert.ok(rows.includes(count - 1 - r));
  // The bend at the round ends falls to a quarter from sketch to sketch, so this pair deviates least.
  for (const r of [5, 6]) assert.ok(!rows.includes(r));
});

test("without a limit the fewest sketches and points stay beside those that have to, and without a tolerance all that count", () => {
  const smooth: AutoMovieGeometryLoftAssembly.ISketch = { ...drop, turns: [] };
  const [least, some] = [Infinity, 0.2].map((tolerance) => AutoMovieGeometryLoftAssembly.reduce(smooth, tolerance, { pinned: [7] }));
  assert.ok(least!.rows.length < some!.rows.length);
  assert.ok(least!.points.length < some!.points.length);
  for (const { points } of [least!, some!]) for (const j of [0, 7]) assert.ok(points.includes(j));

  // No curve through the others passes a sketch or a point of this one.
  const rough: AutoMovieGeometryLoftAssembly.ISketch = { ...ring, rows: ring.rows.map((row, i) =>
    row.map(([x, y, z], j): AutoMovieVector3Tuple => [x + sin(7 * i + 3 * j), y + cos(5 * i + 11 * j), z])) };
  const all = AutoMovieGeometryLoftAssembly.reduce(rough, 0);
  assert.deepEqual(all.rows, rough.rows.map((_row, i) => i));
  assert.deepEqual(all.points, rough.rows[0]!.map((_point, j) => j));
  all.places.forEach((row, i) => row.forEach((at, j) => at.forEach((v, a) =>
    assert.ok(Math.abs(v - rough.rows[i]![j]![a]!) < 1e-9))));
});
