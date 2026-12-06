import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { chooseQuadrupedBodyRoot } from "./chooseQuadrupedBodyRoot";

const EPSILON_AT_TWO = 256 * Number.EPSILON * 2;

describe("chooseQuadrupedBodyRoot", (): void => {
  test("keeps the gait's preferred height when it lies inside the interval", (): void => {
    assert.equal(chooseQuadrupedBodyRoot({ minimum: -0.5, maximum: 0.5 }, 0.125, 2), 0.125);
    assert.equal(chooseQuadrupedBodyRoot({ minimum: -0.5, maximum: 0.5 }, 0, 2), 0);
  });

  test("takes the nearest height just inside a bound the preference passes", (): void => {
    // The interval is shrunk by 256 ulps of the largest magnitude in play.
    assert.equal(chooseQuadrupedBodyRoot({ minimum: -0.5, maximum: 0.5 }, 1, 2), 0.5 - EPSILON_AT_TWO);
    assert.equal(chooseQuadrupedBodyRoot({ minimum: -0.5, maximum: 0.5 }, -1, 2), -0.5 + EPSILON_AT_TWO);
  });

  test("keeps the bounds themselves when the interval is too thin to shrink", (): void => {
    assert.equal(chooseQuadrupedBodyRoot({ minimum: 0.25, maximum: 0.25 }, 1, 2), 0.25);
    assert.equal(chooseQuadrupedBodyRoot({ minimum: 0.25, maximum: 0.25 }, -1, 2), 0.25);
  });

  test("refuses an unordered interval or a scale that is not positive", (): void => {
    const unordered = (error: unknown): boolean =>
      error instanceof RangeError && error.message === "The quadruped body-root interval must be ordered";
    assert.throws(() => chooseQuadrupedBodyRoot({ minimum: 1, maximum: 0 }, 0, 2), unordered);
    assert.throws(() => chooseQuadrupedBodyRoot({ minimum: 0, maximum: 1 }, 0, 0), unordered);
  });
});
