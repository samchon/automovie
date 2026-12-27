import type { IAutoMovieModelEllipticArc, IAutoMovieSweep } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { arcSegments } from "../model-form/arcSegments";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { outlinePoints } from "../model-form/outlinePoints";
import { drawSweepPolygons } from "./drawSweepPolygons";

/** A board with a round end, as large as stated, about its own middle. The arc gives the two corners in which it ends. */
function board(size: number): (IAutoMovieModelEllipticArc | { x: number; y: number })[] {
  return [
    { x: -size, y: -size },
    { center: { x: size, y: 0 }, radii: { x: size, y: size }, from: -90, to: 90 },
    { x: -size, y: size },
  ];
}

const hole: IAutoMovieModelEllipticArc =
  { center: { x: 0, y: 0 }, radii: { x: 0.02, y: 0.03 }, from: 0, to: 360 };

test("an arc of a polygon has the corners that it has in an extrusion", () => {
  assert.deepEqual(drawSweepPolygons([{ type: "polygon", points: board(0.1) }], 1e-3), [outlinePoints(board(0.1))]);
});

test("the arcs of one place take equally many edges, as many as the largest of them needs", () => {
  const [small, large] = drawSweepPolygons(
    [0.01, 0.5].map((size) => ({ type: "polygon" as const, points: board(size) })), 1e-3) as [
    { x: number; y: number }[], { x: number; y: number }[]];
  const { from, to } = board(1)[1] as IAutoMovieModelEllipticArc;
  const needed: number = arcSegments({ ...hole, from, to }, { x: 0.5, y: 0.5 });
  assert.ok(needed > arcSegments({ ...hole, from, to }, { x: 0.01, y: 0.01 }));
  assert.equal(large.length, needed + 3);
  assert.equal(small.length, large.length);
  small.forEach(({ x, y }, i) =>
    assert.ok(Math.abs(50 * x - large[i]!.x) <= 1e-12 && Math.abs(50 * y - large[i]!.y) <= 1e-12));
});

test("a drawn sweep of a round outline with an oval opening is closed and has the volume of its outlines", () => {
  // With stated edges the outlines do not depend on how closely a sweep follows an arc.
  const outer = board(0.1).map((item) => "x" in item ? item : { ...item, segments: 12 });
  const opening: IAutoMovieModelEllipticArc = { ...hole, segments: 16 };
  const stations: IAutoMovieSweep.IStation[] = [0, 1].map((at) => ({
    at, section: { type: "polygon", points: outer }, holes: [{ type: "polygon", points: [opening] }],
  }));
  const topology = inspectMeshTopology(modelDrawingMesh({ type: "sweep", sweep: {
    spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0.5 }], normal: { x: 1, y: 0, z: 0 } }, stations,
  } }));
  assert.ok(topology.watertight && !topology.degenerate);
  const area = (points: readonly { x: number; y: number }[]): number => points.reduce((sum, { x, y }, i) => {
    const next = points[(i + 1) % points.length]!;
    return sum + (x * next.y - y * next.x) / 2;
  }, 0);
  const expected: number = 0.5 * (area(outlinePoints(outer)) - area(outlinePoints([opening])));
  assert.ok(Math.abs(topology.volume - expected) <= 1e-12, `${topology.volume} against ${expected}`);
});

test("solves perimeter-defined elliptic arcs once per arc without re-evaluating ellipseAxes during outlinePoints", () => {
  const makeTracked = (
    x: number,
    perimeter: number,
    onRead: () => void,
  ): IAutoMovieModelEllipticArc => ({
    center: { x: 0, y: 0 },
    radii: {
      x,
      get perimeter(): number {
        onRead();
        return perimeter;
      },
    },
    from: 0,
    to: 360,
  });

  const perimeters: readonly number[] = [0.42, 0.55, 0.71, 0.9];
  let reads: number = 0;
  const polygons = perimeters.map((p: number, idx: number) => ({
    type: "polygon" as const,
    points: [makeTracked(0.05 + 0.01 * idx, p, (): void => { ++reads; })],
  }));
  const drawn = drawSweepPolygons(polygons, 1e-3);

  // Each perimeter-defined arc must be solved exactly once (1 read per polygon, never 2N).
  assert.equal(reads, perimeters.length);
  assert.equal(drawn.length, perimeters.length);

  // Parity: every polygon matches outlinePoints using the unified segment count bit-for-bit.
  const segmentCount: number = drawn[0]!.length;
  for (let i: number = 0; i < perimeters.length; ++i) {
    assert.equal(drawn[i]!.length, segmentCount);
    const ref = outlinePoints([
      {
        center: { x: 0, y: 0 },
        radii: { x: 0.05 + 0.01 * i, perimeter: perimeters[i]! },
        from: 0,
        to: 360,
        segments: segmentCount,
      },
    ]);
    assert.equal(drawn[i]!.length, ref.length);
    for (let k: number = 0; k < ref.length; ++k) {
      assert.ok(Object.is(drawn[i]![k]!.x, ref[k]!.x));
      assert.ok(Object.is(drawn[i]![k]!.y, ref[k]!.y));
    }
  }

  // Positive control: distinct perimeters produce distinct vertical extents.
  const maxY = (pts: readonly { readonly y: number }[]): number =>
    Math.max(...pts.map(({ y }) => y));
  assert.ok(maxY(drawn[3]!) > maxY(drawn[0]!) + 0.05);
});
