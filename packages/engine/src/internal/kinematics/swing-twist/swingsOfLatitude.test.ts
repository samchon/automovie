import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { SWING_TWIST_REACH_MARGIN as M } from "./SWING_TWIST_REACH_MARGIN";
import { swingsOfLatitude } from "./swingsOfLatitude";

function near(actual: { low: number; high: number }, low: number, high: number): void {
  assert.ok(Math.abs(actual.low - low) <= 1e-6 && Math.abs(actual.high - high) <= 1e-6, JSON.stringify(actual));
}

describe("swingsOfLatitude", () => {
  test("returns a swing interval and its mirror about a quarter turn", () => {
    // asin(sin s) in [0, 30] for s in [0, 30] and [150, 180].
    const [near0, mirror] = swingsOfLatitude({ low: 0, high: 30 }, 1);
    near(near0!, 0, 30 + M);
    near(mirror!, 150 - M, 180);
  });

  test("reaches the quarter turn when the scaled sine covers 1", () => {
    // asin(sin s / 2) never leaves [0, 30], inside [0, 90]: every swing is admitted.
    const [near0, mirror] = swingsOfLatitude({ low: 0, high: 90 }, 0.5);
    near(near0!, 0, 90 + M);
    near(mirror!, 90 - M, 180);
  });

  test("admits every swing or none for a zero scale", () => {
    assert.deepEqual(swingsOfLatitude({ low: -10, high: 10 }, 0), [{ low: 0, high: 180 }]);
    assert.deepEqual(swingsOfLatitude({ low: 10, high: 20 }, 0), []);
  });
});
