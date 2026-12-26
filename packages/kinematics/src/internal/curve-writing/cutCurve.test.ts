import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cutCurve as cutStagedCurve } from "../staged-motion/cutCurve";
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

  test("cutCurve on an interior point cut [0.4, 0.4] matches staged-motion/cutCurve and handles repeated rise", (): void => {
    const linear: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(2, 5, 0, 0),
    };
    const pointCut: IAutoMovieStagedCurve = cutCurve(linear, 0.4, 0.4);
    const stagedPoint: IAutoMovieStagedCurve = cutStagedCurve(linear, { start: 0.4, end: 0.4 });
    const outA: Float64Array = new Float64Array(1);
    const outB: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(pointCut, 0.4, "right", outA);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(stagedPoint, 0.4, "right", outB);
    assert.ok(Math.abs(outA[0]! - 4) <= 1e-12, `expected 4 at 0.4, got ${outA[0]}`);
    assert.ok(Math.abs(outA[0]! - outB[0]!) <= 1e-12);

    const rising: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.2),
      coefficients: Float64Array.of(1, 0, 0, 0),
      repeats: { count: 5, rise: Float64Array.of(3) },
    };
    const repPoint: IAutoMovieStagedCurve = cutCurve(rising, 0.45, 0.45);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(repPoint, 0.45, "right", outA);
    assert.ok(Math.abs(outA[0]! - 7) <= 1e-12, `expected 1 + 2*3 = 7 at 0.45, got ${outA[0]}`);
  });

  test("overwriteCurve pads trimmed before-curve gaps so chained pieces never stretch across empty time", (): void => {
    // Simulates a folded before-curve ending at 1.0 followed by a new piece starting at 1.3.
    const before: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 3, 0, 0),
    };
    const added: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(1.3, 1.4, 1.8),
      coefficients: Float64Array.of(
        3, 0, 0, 1000, // at dt = 0.1: value = 4.0 (stretching dt to 0.4 would give 67.0!)
        4, 30, 0, 0,
      ),
    };
    const merged: IAutoMovieStagedCurve = overwriteCurve({
      kind: "scalar",
      before,
      curve: added,
      values: Float64Array.of(3),
      time: { start: 1.3, end: 1.8 },
      life: { start: 0, end: 2.2 },
    });
    assert.deepEqual([...merged.times], [0, 1, 1.3, 1.4, 1.8, 2.2]);
    const left: Float64Array = new Float64Array(1);
    const right: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(merged, 1.4, "left", left);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(merged, 1.4, "right", right);
    assert.ok(Math.abs(left[0]! - 4) < 1e-12, `left at 1.4 = ${left[0]}`);
    assert.ok(Math.abs(right[0]! - 4) < 1e-12, `right at 1.4 = ${right[0]}`);
  });
});
