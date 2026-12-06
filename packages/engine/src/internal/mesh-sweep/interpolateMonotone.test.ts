import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { interpolateMonotone } from "./interpolateMonotone";

describe("interpolateMonotone", () => {
  test("interpolates the cubic Hermite of its slopes without overshoot and holds its ends", () => {
    const curve = interpolateMonotone({ knots: [0, 1, 2, 3], values: [0, 1, 3, 3] });
    // On [1, 2] the values 1 and 3 with slopes 1.5 and 0 give, at the midpoint,
    // 1 / 2 + 1.5 / 8 + 3 / 2 = 2.1875.
    assert.ok(Math.abs(curve(1.5) - 2.1875) <= 1e-12);
    assert.deepEqual([curve(-2), curve(7)], [0, 3]);
    const hill = interpolateMonotone({ knots: [0, 1, 2], values: [0, 1, 0] });
    for (let k: number = 0; k < 200; ++k) {
      const value: number = hill(k / 100);
      assert.ok(value >= 0 && value <= 1, `hill at ${k / 100}: ${value}`);
    }
    const line = interpolateMonotone({ knots: [0, 2, 3], values: [0, 2, 3] });
    for (const x of [0.5, 1, 1.5, 2.5]) assert.ok(Math.abs(line(x) - x) <= 1e-12);
  });

  test("repeats a periodic curve and keeps a single knot constant", () => {
    const loop = interpolateMonotone({ knots: [0, 1, 2], values: [0, 1, 2], period: 3 });
    for (const x of [0.25, 1.5, 2.5]) {
      assert.ok(Math.abs(loop(x + 3) - loop(x)) <= 1e-12);
      assert.ok(Math.abs(loop(x - 6) - loop(x)) <= 1e-12);
    }
    assert.equal(interpolateMonotone({ knots: [1], values: [4] })(9), 4);
  });

  test("refuses no knot, a missing value, a repeated knot and a knot at the period", () => {
    for (const [props, message] of [
      [{ knots: [], values: [] }, /needs at least one knot/],
      [{ knots: [0, 1], values: [0] }, /needs one value per knot/],
      [{ knots: [0, 0], values: [0, 1] }, /knot 1 does not increase/],
      [{ knots: [0, 3], values: [0, 1], period: 3 }, /periodic knots must lie in \[0, period\)/],
    ] as const)
      assert.throws(() => interpolateMonotone(props), message);
  });
});
