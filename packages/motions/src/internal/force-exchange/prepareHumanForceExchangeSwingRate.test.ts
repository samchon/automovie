import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanForceExchangeSwingRate } from "./prepareHumanForceExchangeSwingRate";

describe("prepareHumanForceExchangeSwingRate", () => {
  const rate = prepareHumanForceExchangeSwingRate(-9.81 / 1.1, 0.5, 2);

  test("advances the angle by its rate and the rate by the pendulum's restoring term", () => {
    const after = rate(0.8, [0.3, -1.4]);
    assert.equal(after.dx[0], -1.4);
    assert.equal(after.dx[1], (-9.81 / 1.1) * Math.sin(0.3));
  });

  test("adds the pull's drive before its end, but not at or after it", () => {
    const x: readonly number[] = [0.3, 0];
    const free: number = rate(0.9, x).dx[1]!;
    assert.ok(Math.abs(rate(0.2, x).dx[1]! - free - 2) < 1e-12);
    assert.equal(rate(0.5, x).dx[1], free);
  });

  test("rests at the bottom with no drive", () => {
    assert.deepEqual(rate(1, [0, 0]).dx, [0, 0]);
  });
});
