import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import { acceptStaged } from "../test/acceptStaged";
import { correctCurve } from "./correctCurve";
import { correctCurves } from "./correctCurves";
import { repeatCurve } from "./repeatCurve";

const limits = (curve: IAutoMovieStagedCurve, second: number) =>
  (["left", "right"] as const).map((side) => {
    const sample = new Float64Array(2);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, sample, sample.subarray(1));
    return [...sample];
  });

test.each([8, 16])("%i rising passes add their final rise to the terminal exactly once", (count) => {
  const base: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1,
    times: Float64Array.from({ length: count + 1 }, (_, i) => i),
    coefficients: Float64Array.from({ length: 4 * count }, (_, i) => i % 4 === 0 ? i / 4 : i % 4 === 1 ? 1 : 0),
    terminal: Float64Array.of(7),
  };
  const folded = repeatCurve(base);
  assert.equal(folded.times.length, 2);
  assert.equal(folded.repeats?.count, count);
  for (const second of [1, count - 1, count, count + 1])
    assert.deepEqual(limits(folded, second), limits(base, second));
  const tiny = { ...base, terminal: Float64Array.of(Number.MIN_VALUE) };
  assert.deepEqual(limits(repeatCurve(tiny), count), [[count, 1], [Number.MIN_VALUE, 0]]);
});

test.each([8, 16])("%i disjoint corrections preserve both sides of a final step", (count) => {
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0),
    terminal: Float64Array.of(7),
  };
  const corrections = Array.from({ length: count }, (_, i) => {
    const start = i / count;
    const end = start + 0.5 / count;
    return {
      curve: { ...curve, times: Float64Array.of(start, end), coefficients: Float64Array.of(1, 0, 0, 0) },
      interval: { start, end },
    };
  });
  const single = correctCurve(curve, corrections[0]!.curve, corrections[0]!.interval);
  const many = correctCurves(curve, corrections.reverse());
  for (const result of [single, many]) assert.deepEqual(limits(result, 1), [[1, 1], [7, 0]]);
  assert.equal(many.times.length, 2 * count + 1);
  const last = { curve: { ...curve, times: Float64Array.of(1 - 0.5 / count, 1) },
    interval: { start: 1 - 0.5 / count, end: 1 } };
  const withLast = correctCurves(curve, [last, ...corrections]);
  assert.deepEqual(limits(withLast, 1), [[1 + 0.5 / count, 2], [14, 0]]);
});

test("a large origin cannot hide the last pass on another axis", () => {
  for (const origin of [0, 2 ** 34]) {
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(
        origin, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        origin + 1, 1, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 0,
      ),
    };
    assert.equal(repeatCurve(place), place);
    const [result] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
      pieces: [{ body: 0, holder: -1, interval: { start: 0, end: 2 },
        place, attitude: null, coordinates: [], still: new Float64Array() }],
      corrections: [], demand: null, last: true, tolerance: { distance: 1e-6, angle: 1e-6, time: 1e-6 },
    }));
    assert.ok(result?.place);
    assert.equal(result.place.repeats, undefined);
    for (const second of [0, 1, 1.5, 2])
      for (const side of ["left", "right"] as const) {
        const sample = (source: IAutoMovieStagedCurve) => {
          const data = new Float64Array(6);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(source, second, side, data, data.subarray(3));
          return data;
        };
        assert.deepEqual(sample(result.place), sample(place));
        if (second === 2 && side === "left")
          assert.deepEqual([...sample(result.place)], [origin + 2, 0.01, 0, 1, 0.02, 0]);
      }
  }
});
