import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly as Loft } from "./AutoMovieGeometryLoftAssembly";

test("a sparse chart follows the new chords through both tips, the seam and a change of axis", () => {
  for (const scale of [0.1, 1, 10]) {
    const rows: AutoMovieVector3Tuple[][] = [1, 3, 2].map((width, x) => [
      [x, width * scale, 0], [x, 0, scale], [x, -width * scale, 0], [x, 0, -scale],
    ]);
    const sketch: Loft.ISketch = {
      rows, start: [-1, 0, 0], end: [3, 0, 0], detail: scale,
      places: [5, 10, 13], turns: [{ row: 1, points: [0, 2] }],
    };
    const charts = Float64Array.of(2, 1, -1, 0, 1, 0, 0, 0.5, 3, 0, 1, 0);
    assert.deepEqual(Loft.sample(sketch, charts), Float64Array.of(
      2, 2 * scale, 0, -1, 0, 0, 1, 3 * scale, 0, 0, -scale, 0, 3, 0, 0, 1, 3 * scale, 0,
    ));
    assert.equal(Loft.sample(sketch, new Float64Array()).length, 0);
    assert.throws(() => Loft.sample(sketch, Float64Array.of(0)), RangeError);
    assert.throws(() => Loft.sample(sketch, Float64Array.of(4, 0)), RangeError);
  }
});

test("an uneven tube recovers its own grid in mesh order without dividing the loft", () => {
  const sketch: Loft.ISketch = {
    rows: [0, 2, 4].map((y) => [[2, y, 0], [0, y, 1], [-1, y, 0], [0, y, -2]]),
    start: [0, -2, 0], end: [0, 6, 0], detail: 0.25,
  };
  const { charts, positions } = Loft.mesh({ type: "part", sketch, name: "tube" });
  assert.ok(positions.length > 3 * 12);
  let divisions: number = 0;
  const sampled = Loft.sample({ ...sketch, get detail() {
    ++divisions;
    return sketch.detail;
  } }, charts);
  assert.equal(divisions, 0);
  assert.equal(sampled.length, positions.length);
  // Recovering a normalized chord and a fractional station costs a few last bits.
  for (let i = 0; i < positions.length; ++i)
    assert.ok(Math.abs(positions[i]! - sampled[i]!) <= 64 * Number.EPSILON * 6);
});

test("a closed loft through corners continues across its last station", () => {
  const sketch: Loft.ISketch = {
    detail: 1, corners: [0, 1, 2, 3],
    rows: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, z]) =>
      [[4 * x!, 0, 4 * z!], [4 * x!, 1, 4 * z!], [3 * x!, 1, 3 * z!], [3 * x!, 0, 3 * z!]]),
  };
  assert.deepEqual(Loft.sample(sketch, Float64Array.of(4, 0.125, 0, 0.125, 3, 0.25)),
    Float64Array.of(4, 0.5, 0, 4, 0.5, 0, 0, 1, -4));
});
