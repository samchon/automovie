import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tensionSegmentsWithinRange } from "./tensionSegmentsWithinRange";

describe("tensionSegmentsWithinRange", () => {
  const xs: number[] = [0, 1];
  const ys: number[] = [0, 1];

  test("admits a chord without curvature", () => {
    assert.equal(within(xs, ys, [0, 0], 0), true);
    assert.equal(within(xs, ys, [0, 0], 2), true);
  });

  test("admits a mild bend that stays between the knots", () => {
    // s(t) = t - (M / 2) t (1 - t) stays in [0, 1] for M = 0.5.
    assert.equal(within(xs, ys, [0.5, 0.5], 0), true);
  });

  test("rejects a bend past a tenth of the local variation", () => {
    // s(1/16) = (1/16) (1 - 20 * 15/16) = -1.109... is below -0.1.
    assert.equal(within(xs, ys, [40, 40], 0), false);
    assert.equal(within(xs, ys, [-40, -40], 0), false);
  });

  test("allows a flat segment no overshoot at all", () => {
    // Every neighbouring rise is 0, so any bend leaves the range.
    assert.equal(within([0, 1], [2, 2], [1e-6, 1e-6], 0), false);
  });

  test("fills the shared hyperbolic weight table from 7 n", () => {
    const scratch: Float64Array = new Float64Array(7 * 2 + 17);
    tensionSegmentsWithinRange(xs, ys, [0, 0], 2, 0, 2, scratch);
    assert.equal(scratch[14], 0);
    assert.equal(scratch[14 + 16], 1);
    assert.ok(
      Math.abs(scratch[14 + 8]! - Math.sinh(1) / Math.sinh(2)) <= 1e-15,
    );
  });
});

function within(
  xs: number[],
  ys: number[],
  m: number[],
  tension: number,
): boolean {
  const n: number = xs.length;
  const scratch: Float64Array = new Float64Array(7 * n + 17);
  return tensionSegmentsWithinRange(xs, ys, m, n, 0, tension, scratch);
}
