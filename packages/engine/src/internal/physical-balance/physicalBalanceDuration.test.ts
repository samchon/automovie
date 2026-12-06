import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalBalanceDuration } from "./physicalBalanceDuration";

describe("physicalBalanceDuration", () => {
  test("times a long step by its minimum-jerk peak acceleration", () => {
    // 10 sqrt(3) / 3 x 0.6 = 2 sqrt(3) outweighs 32 x 0.1.
    assert.ok(
      Math.abs(physicalBalanceDuration(0.6, 0.1, 1) - Math.sqrt(2 * Math.sqrt(3))) < 1e-12,
    );
  });

  test("times a short step by its clearance", () => {
    // 32 x 0.5 / 4 = 4.
    assert.equal(physicalBalanceDuration(0, 0.5, 4), 2);
  });

  test("never times a swing under its floor", () => {
    assert.equal(physicalBalanceDuration(0, 0.001, 100), 0.3);
  });
});
