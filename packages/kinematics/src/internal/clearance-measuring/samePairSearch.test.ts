import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sameCurveOn } from "./samePairSearch";

function scalar(
  times: readonly number[],
  pieces: readonly (readonly [number, number, number, number])[],
  extra?: Partial<Pick<IAutoMovieStagedCurve, "terminal" | "repeats">>,
): IAutoMovieStagedCurve {
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.from(times),
    coefficients: Float64Array.from(pieces.flat()),
    ...extra,
  };
}

describe("sameCurveOn", (): void => {
  test("ignores edits outside the queried interval and detects edits inside it", (): void => {
    const a = scalar([0, 1, 2, 3], [
      [1, 0, 0, 0],
      [2, 1, 0, 0],
      [5, 0, 0, 0],
    ]);
    const editedLate = scalar([0, 1, 2, 2.5, 3], [
      [1, 0, 0, 0],
      [2, 1, 0, 0],
      [9, 0, 0, 0],
      [12, 0, 0, 0],
    ]);
    assert.equal(sameCurveOn(a, editedLate, { start: 0, end: 1 }), true);
    assert.equal(sameCurveOn(a, editedLate, { start: 1, end: 2 }), true);
    assert.equal(sameCurveOn(a, editedLate, { start: 0, end: 2 }), true);
    assert.equal(sameCurveOn(a, editedLate, { start: 2, end: 3 }), false);
    assert.equal(sameCurveOn(a, editedLate, { start: 1.5, end: 2.2 }), false);

    // Extra knot strictly inside the queried interval changes trackCurve's knots.
    const extraInside = scalar([0, 0.5, 1, 2, 3], [
      [1, 0, 0, 0],
      [1, 0, 0, 0],
      [2, 1, 0, 0],
      [5, 0, 0, 0],
    ]);
    assert.equal(sameCurveOn(a, extraInside, { start: 0, end: 1 }), false);
    assert.equal(sameCurveOn(a, extraInside, { start: 1, end: 2 }), true);

    // Signed zero distinction.
    const negZero = scalar([0, 1, 2, 3], [
      [1, -0, 0, 0],
      [2, 1, 0, 0],
      [5, 0, 0, 0],
    ]);
    assert.equal(sameCurveOn(a, negZero, { start: 0, end: 1 }), false);
    assert.equal(sameCurveOn(a, negZero, { start: 1, end: 2 }), true);
  });

  test("checks pre-start rest, post-end rest, terminal values, point intervals and repeats", (): void => {
    const a = scalar([1, 2], [[3, 1, 0, 0]]);
    const b = scalar([1, 2], [[3, 2, 0, 0]]);
    // Strictly before first knot, only initial value (3) is observed.
    assert.equal(sameCurveOn(a, b, { start: 0, end: 1 }), true);
    assert.equal(sameCurveOn(a, b, { start: 0, end: 0.5 }), true);
    assert.equal(sameCurveOn(a, b, { start: 0, end: 1.5 }), false);

    // Terminal difference at or after the last knot.
    const t0 = scalar([1, 2], [[3, 1, 0, 0]], { terminal: Float64Array.of(4) });
    const t1 = scalar([1, 2], [[3, 1, 0, 0]], { terminal: Float64Array.of(9) });
    assert.equal(sameCurveOn(t0, t1, { start: 1, end: 1.5 }), true);
    assert.equal(sameCurveOn(t0, t1, { start: 1, end: 2 }), false);
    assert.equal(sameCurveOn(t0, t1, { start: 2, end: 3 }), false);
    assert.equal(sameCurveOn(t0, t1, { start: 2, end: 2 }), false);
    assert.equal(sameCurveOn(t0, t1, { start: 1.5, end: 1.5 }), true);

    // Repeated curves compare full definitions exactly.
    const r0 = scalar([0, 1], [[0, 1, 0, 0]], { repeats: { count: 3, rise: Float64Array.of(1) } });
    const r1 = scalar([0, 1], [[0, 1, 0, 0]], { repeats: { count: 3, rise: Float64Array.of(1) } });
    const r2 = scalar([0, 1], [[0, 1, 0, 0]], { repeats: { count: 4, rise: Float64Array.of(1) } });
    assert.equal(sameCurveOn(r0, r1, { start: 0, end: 1 }), true);
    assert.equal(sameCurveOn(r0, r2, { start: 0, end: 1 }), false);
  });
});
