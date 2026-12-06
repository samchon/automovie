import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareProgressQuadrupedRest } from "./prepareProgressQuadrupedRest";

describe("prepareProgressQuadrupedRest", (): void => {
  const progress = prepareProgressQuadrupedRest({
    startShare: 0.2,
    endShare: 0.6,
  });

  test("holds 0 before and 1 after its window", (): void => {
    for (const value of [-1, 0, 0.2]) assert.equal(progress(value), 0);
    for (const value of [0.6, 0.9, 2]) assert.equal(progress(value), 1);
  });

  test("follows minimum jerk 10u³ - 15u⁴ + 6u⁵ inside", (): void => {
    for (const u of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      const expected: number = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
      assert.ok(Math.abs(progress(0.2 + 0.4 * u) - expected) < 1e-14);
    }
    assert.ok(Math.abs(progress(0.4) - 0.5) < 1e-15);
  });
});
