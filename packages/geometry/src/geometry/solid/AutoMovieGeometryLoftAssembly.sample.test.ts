import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLoftAssembly } from "./AutoMovieGeometryLoftAssembly";

test("a sparse chart follows the new chords through both tips, the seam and a change of axis", () => {
  for (const scale of [0.1, 1, 10]) {
    const rows: AutoMovieVector3Tuple[][] = [1, 3, 2].map((width, x) => [
      [x, width * scale, 0], [x, 0, scale], [x, -width * scale, 0], [x, 0, -scale],
    ]);
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = {
      rows, start: [-1, 0, 0], end: [3, 0, 0], detail: scale,
      places: [5, 10, 13], turns: [{ row: 1, points: [0, 2] }],
    };
    const charts = Float64Array.of(2, 1, -1, 0, 1, 0, 0, 0.5, 3, 0, 1, 0);
    assert.deepEqual(AutoMovieGeometryLoftAssembly.sample(sketch, charts), Float64Array.of(
      2, 2 * scale, 0, -1, 0, 0, 1, 3 * scale, 0, 0, -scale, 0, 3, 0, 0, 1, 3 * scale, 0,
    ));
    assert.equal(AutoMovieGeometryLoftAssembly.sample(sketch, new Float64Array()).length, 0);
    assert.throws(() => AutoMovieGeometryLoftAssembly.sample(sketch, Float64Array.of(0)), RangeError);
    assert.throws(() => AutoMovieGeometryLoftAssembly.sample(sketch, Float64Array.of(4, 0)), RangeError);
  }
});

test("an uneven tube recovers its own grid in mesh order without dividing the loft", () => {
  const sketch: AutoMovieGeometryLoftAssembly.ISketch = {
    rows: [0, 2, 4].map((y) => [[2, y, 0], [0, y, 1], [-1, y, 0], [0, y, -2]]),
    start: [0, -2, 0], end: [0, 6, 0], detail: 0.25,
  };
  const { charts, positions } = AutoMovieGeometryLoftAssembly.mesh({ type: "part", sketch, name: "tube" });
  assert.ok(positions.length > 3 * 12);
  let divisions: number = 0;
  const sampled = AutoMovieGeometryLoftAssembly.sample({ ...sketch, get detail() {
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
  const sketch: AutoMovieGeometryLoftAssembly.ISketch = {
    detail: 1, corners: [0, 1, 2, 3],
    rows: [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, z]) =>
      [[4 * x!, 0, 4 * z!], [4 * x!, 1, 4 * z!], [3 * x!, 1, 3 * z!], [3 * x!, 0, 3 * z!]]),
  };
  assert.deepEqual(AutoMovieGeometryLoftAssembly.sample(sketch, Float64Array.of(4, 0.125, 0, 0.125, 3, 0.25)),
    Float64Array.of(4, 0.5, 0, 4, 0.5, 0, 0, 1, -4));
});

test("sample prepares sketch curves once per batch across N and 2N chart pairs with edit/undo parity", () => {
  const makeSketch = (radius: number): AutoMovieGeometryLoftAssembly.ISketch => ({
    rows: [0, 2, 4].map((y) => [
      [radius, y, 0], [0, y, radius], [-radius, y, 0], [0, y, -radius],
    ]),
    start: [0, -1, 0],
    end: [0, 5, 0],
    detail: 0.5,
  });

  const rowReadsByCount: number[] = [];
  for (const pairs of [16, 32] as const) {
    const base = makeSketch(2);
    let rowGets: number = 0;
    const counted: AutoMovieGeometryLoftAssembly.ISketch = {
      ...base,
      get rows() {
        ++rowGets;
        return base.rows;
      },
    };
    const charts = new Float64Array(2 * pairs);
    for (let i: number = 0; i < pairs; ++i) {
      charts[2 * i] = (i % 4) * 0.5;
      charts[2 * i + 1] = ((i >> 2) % 4) / 4;
    }
    const sampled = AutoMovieGeometryLoftAssembly.sample(counted, charts);
    assert.equal(sampled.length, 3 * pairs);
    rowReadsByCount.push(rowGets);

    // Edit -> undo parity against fresh sampling.
    const edited = AutoMovieGeometryLoftAssembly.sample(makeSketch(3), charts);
    assert.notDeepEqual(edited, sampled);
    assert.deepEqual(AutoMovieGeometryLoftAssembly.sample(makeSketch(2), charts), sampled);
  }
  // Curve preparation reads sketch.rows the exact same constant number of times for N and 2N pairs.
  assert.equal(rowReadsByCount[0], rowReadsByCount[1]);
});
