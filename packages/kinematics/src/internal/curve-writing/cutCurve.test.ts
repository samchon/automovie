import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { unrollPieces } from "../motion-addition/unrollPieces";
import { trackCurve } from "../staged-motion/trackCurve";
import { coverTime } from "./coverTime";
import { cutCurve } from "./cutCurve";
import { overwriteCurve } from "./overwriteCurve";

describe("Cutting repeated and bounded curves", (): void => {
  test.each([4, 8])("only the last of %i passes takes the terminal step", (count) => {
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(1, 2, 0, 0), terminal: Float64Array.of(7),
      repeats: { count, rise: Float64Array.of(2) },
    };
    const before = cutCurve(curve, 0.5, count - 0.5);
    assert.equal(before.terminal, undefined);
    for (const whole of [unrollPieces(curve), cutCurve(curve, 0.5, count), coverTime(curve, { start: 0, end: count + 1 })]) {
      assert.equal(coverTime.valuesAt(whole, count - 1, "right")[0], 2 * count - 1);
      assert.equal(coverTime.valuesAt(whole, count, "left")[0], 2 * count + 1);
      assert.equal(coverTime.valuesAt(whole, count, "right")[0], 2 * count + 5);
      assert.equal(coverTime.valuesAt(whole, count + 1, "right")[0], 2 * count + 5);
    }
  });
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

  test("an infinite second cuts nothing on its side, and a curve wholly outside stands at its nearer end", (): void => {
    const base: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(2, 5, 0, 0),
    };
    const partOf = (start: number, end: number) => {
      const { times, coefficients } = cutCurve(base, start, end);
      return { times: [...times], begins: coefficients[0], rate: coefficients[1] };
    };
    assert.deepEqual(partOf(-Infinity, 0.5), { times: [0, 0.5], begins: 2, rate: 5 });
    assert.deepEqual(partOf(0.5, Infinity), { times: [0.5, 1], begins: 4.5, rate: 5 });
    assert.deepEqual(partOf(-Infinity, -3), { times: [-4, -3], begins: 2, rate: 0 });
    assert.deepEqual(partOf(4, Infinity), { times: [4, 5], begins: 7, rate: 0 });
  });

  test("cutCurve on an interior point keeps the value there, also in a later pass", (): void => {
    const linear: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(2, 5, 0, 0),
    };
    const pointCut: IAutoMovieStagedCurve = cutCurve(linear, 0.4, 0.4);
    const out: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(pointCut, 0.4, "right", out);
    assert.ok(Math.abs(out[0]! - 4) <= 1e-12, `expected 4 at 0.4, got ${out[0]}`);

    const rising: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.2),
      coefficients: Float64Array.of(1, 0, 0, 0),
      repeats: { count: 5, rise: Float64Array.of(3) },
    };
    const repPoint: IAutoMovieStagedCurve = cutCurve(rising, 0.45, 0.45);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(repPoint, 0.45, "right", out);
    assert.ok(Math.abs(out[0]! - 7) <= 1e-12, `expected 1 + 2*3 = 7 at 0.45, got ${out[0]}`);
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
