import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { trackCurve } from "../staged-motion/trackCurve";
import { cutCurve } from "./cutCurve";
import { overwriteCurve } from "./overwriteCurve";

describe("Cutting repeated and bounded curves", (): void => {
  test("cutCurve unrolls repeating curves cleanly across pass boundaries and stays trackable", (): void => {
    const repeated: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(0, 2, 0, 0, 1, -2, 0, 0),
      repeats: { count: 4, rise: Float64Array.of(0) },
    };
    const cut: IAutoMovieStagedCurve = cutCurve(repeated, 1.185, 2.7);
    assert.equal(cut.repeats, undefined);
    assert.equal(cut.times[0], 1.185);
    assert.equal(cut.times.at(-1), 2.7);
    for (let i: number = 1; i < cut.times.length; ++i)
      assert.ok(cut.times[i]! > cut.times[i - 1]!);
    const out: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(cut, 1.25, "right", out);
    assert.ok(Math.abs(out[0]! - 0.5) < 1e-12);
    const overwritten: IAutoMovieStagedCurve = overwriteCurve({
      kind: "scalar",
      before: repeated,
      curve: {
        kind: "scalar",
        width: 1,
        times: Float64Array.of(1.185, 1.269),
        coefficients: Float64Array.of(3, 0, 0, 0),
      },
      values: Float64Array.of(3),
      time: { start: 1.185, end: 1.269 },
      life: { start: 0, end: 4 },
    });
    const tracked = trackCurve(overwritten, { start: 1.185, end: 1.269 });
    assert.equal(tracked.stretches.length, 1);
  });

  test("cutCurve outside a curve's time range holds the clamped endpoint monotonically", (): void => {
    const base: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(2, 5, 0, 0),
    };
    const after: IAutoMovieStagedCurve = cutCurve(base, 1.5, 2.5);
    assert.deepEqual([...after.times], [1.5, 2.5]);
    assert.equal(after.coefficients[0], 7);
    const before: IAutoMovieStagedCurve = cutCurve(base, -2, -1);
    assert.deepEqual([...before.times], [-2, -1]);
    assert.equal(before.coefficients[0], 2);
  });
});
