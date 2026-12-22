import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { findSplineSpan } from "./findSplineSpan";
import type { ISplineWeights } from "./ISplineWeights";
import { readSplineWeights } from "./readSplineWeights";

/** Knots with uneven spans, a triple knot at both ends and one inside. */
const KNOTS: readonly number[] = [0, 0, 0, 0.5, 2, 3, 3, 3, 4, 6, 6, 6];
const TIMES: readonly number[] = [0.2, 0.5, 1.1, 2, 2.9, 3.4, 4, 5.5];

/** Blend controls by the weights at a time. */
function blend(controls: readonly number[], weights: ISplineWeights, of: "value" | "rate"): number {
  return weights[of].reduce((sum, weight, i) => sum + weight * (controls[weights.first + i] ?? 0), 0);
}
/** The control of a quadratic at each pair of knots: its polar form, by the blossom. */
const controls = (polar: (u: number, v: number) => number): number[] =>
  KNOTS.slice(0, -3).map((_, i) => polar(KNOTS[i + 1]!, KNOTS[i + 2]!));

describe("readSplineWeights", () => {
  it("reproduces every polynomial up to the second degree with its rate", () => {
    const one = controls(() => 1), line = controls((u, v) => (u + v) / 2), square = controls((u, v) => u * v);
    for (const time of TIMES) for (const left of [false, true]) {
      const weights = readSplineWeights(KNOTS, time, left);
      for (const [list, value, rate] of [[one, 1, 0], [line, time, 1], [square, time * time, 2 * time]] as const) {
        assert.ok(Math.abs(blend(list, weights, "value") - value) < 1e-12, `${time}`);
        assert.ok(Math.abs(blend(list, weights, "rate") - rate) < 1e-12, `${time}`);
      }
    }
  });

  it("keeps the rate through a single knot and jumps at a triple one", () => {
    const wave: readonly number[] = [0.3, -1, 2, 0.5, 1, -2, 0.7, 3, 1];
    const sides = (time: number, of: "value" | "rate"): readonly number[] =>
      [true, false].map((left) => blend(wave, readSplineWeights(KNOTS, time, left), of));
    for (const of of ["value", "rate"] as const) for (const time of [0.5, 2, 4]) {
      const [before = 0, after = 0] = sides(time, of);
      assert.ok(Math.abs(before - after) < 1e-12, `${of} at ${time}`);
    }
    // Each side of the triple knot ends at a control of its own.
    assert.deepEqual(sides(3, "value"), [wave[4], wave[5]]);
  });

  it("starts and ends at zero with no rate where the end knots are single", () => {
    const open: readonly number[] = [0, 1, 2, 3, 4];
    for (const [time, left] of [[0, false], [4, true]] as const) {
      const weights = readSplineWeights(open, time, left);
      assert.equal(blend([5, -3], weights, "value"), 0);
      assert.equal(blend([5, -3], weights, "rate"), 0);
    }
  });

  it("finds the span on the side that is asked", () => {
    assert.equal(findSplineSpan(KNOTS, 2, true), 3);
    assert.equal(findSplineSpan(KNOTS, 2, false), 4);
    assert.equal(findSplineSpan(KNOTS, 3, true), 4);
    assert.equal(findSplineSpan(KNOTS, 3, false), 7);
    // The two ends have one side only.
    assert.equal(findSplineSpan(KNOTS, 0, true), 2);
    assert.equal(findSplineSpan(KNOTS, 6, false), 8);
  });
});
