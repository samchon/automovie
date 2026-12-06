import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareWeight } from "./prepareWeight";

describe("prepareWeight", () => {
  test("ramps by the minimum-jerk share to the peak and back inside a half-open window", () => {
    // s(u) = 10u^3 - 15u^4 + 6u^5: s(1/2) = 1/2 and s(1/4) = 53/512.
    const weight = prepareWeight({ start: 0, end: 4, rise: 1, fall: 2, peak: 0.5 });
    for (const [t, expected] of [
      [-0.25, 0],
      [0, 0],
      [0.5, 0.25],
      [1, 0.5],
      [1.5, 0.5],
      [2, 0.5],
      [3, 0.25],
      [3.5, (0.5 * 53) / 512],
      [4, 0],
    ] as const)
      assert.ok(Math.abs(weight(t) - expected) <= 1e-15, `at ${t}: ${weight(t)}`);
  });

  test("holds the peak at once on a ramp of no length", () => {
    const weight = prepareWeight({ start: 1, end: 2, rise: 0, fall: 0, peak: 0.75 });
    assert.equal(weight(1), 0.75);
    assert.equal(weight(1.999), 0.75);
    assert.equal(weight(2), 0);
  });
});
