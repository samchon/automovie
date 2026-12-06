import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { SWING_TWIST_REACH_MARGIN as M } from "./SWING_TWIST_REACH_MARGIN";
import { swingsOfLongitude } from "./swingsOfLongitude";

function near(actual: { low: number; high: number } | null, low: number, high: number): void {
  assert.ok(actual !== null && Math.abs(actual.low - low) <= 1e-9 && Math.abs(actual.high - high) <= 1e-9, JSON.stringify(actual));
}

describe("swingsOfLongitude", () => {
  test("is the identity for a unit coefficient on the near reading", () => {
    // atan2(sin s, cos s) = s.
    near(swingsOfLongitude({ low: 10, high: 40 }, 1, false), 10 - M, 40 + M);
  });

  test("reads a negative coefficient's side by the interval's sign", () => {
    assert.equal(swingsOfLongitude({ low: 10, high: 40 }, -1, false), null);
    near(swingsOfLongitude({ low: -40, high: -10 }, -1, false), 10 - M, 40 + M);
  });

  test("adds half a turn on the far reading", () => {
    near(swingsOfLongitude({ low: -170, high: -140 }, 1, true), 10 - M, 40 + M);
  });

  test("reaches a size t at atan2(sin t, |c| cos t)", () => {
    // t = 45, c = 1/2: atan(2) degrees.
    const atan2deg: number = (Math.atan(2) * 180) / Math.PI;
    near(swingsOfLongitude({ low: 45, high: 45 }, 0.5, false), atan2deg - M, atan2deg + M);
  });
});
