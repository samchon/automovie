import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMiddleBounds } from "./prepareMiddleBounds";

// The sinusoid a + b cos s + c sin s at swivel s, degrees.
function value(f: IAutoMovieSwivelArcs.ISinusoid, degrees: number): number {
  const s: number = (degrees * Math.PI) / 180;
  return f.a + f.b * Math.cos(s) + f.c * Math.sin(s);
}

// A bound set admits a swivel where no bound is positive.
function admits(bounds: IAutoMovieSwivelArcs.ISinusoid[], degrees: number): boolean {
  return bounds.every((f: IAutoMovieSwivelArcs.ISinusoid): boolean => value(f, degrees) <= 1e-12);
}

// The middle angle's sine reads sin s, so the angle equals the swivel on [-90, 90].
const SINE: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 0, c: 1 };

describe("prepareMiddleBounds", () => {
  test("bounds the sine between the range's ends", () => {
    const bounds = prepareMiddleBounds(-30, 60, false)(SINE);
    assert.equal(bounds.length, 2);
    for (const [degrees, admitted] of [[0, true], [-29, true], [59, true], [-31, false], [61, false]] as const)
      assert.equal(admits(bounds, degrees), admitted, `swivel ${degrees}`);
  });

  test("drops an end at or past a quarter turn, which the sine always meets", () => {
    const upper = prepareMiddleBounds(-30, 120, false)(SINE);
    assert.equal(upper.length, 1);
    assert.equal(admits(upper, 89), true);
    assert.equal(admits(upper, -31), false);
    assert.deepEqual(prepareMiddleBounds(-100, 100, false)(SINE), []);
  });

  test("refuses every swivel when the range misses the sine's half turn", () => {
    assert.deepEqual(prepareMiddleBounds(100, 170, false)(SINE), [{ a: 1, b: 0, c: 0 }]);
  });

  test("mirrors the range about a quarter turn for the alternate branch", () => {
    // The alternate branch reads 180 - angle, so [120, 150] bounds the sine to [30, 60].
    const bounds = prepareMiddleBounds(120, 150, true)(SINE);
    for (const [degrees, admitted] of [[45, true], [29, false], [61, false]] as const)
      assert.equal(admits(bounds, degrees), admitted, `swivel ${degrees}`);
  });
});
