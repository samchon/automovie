import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { makeMotionKeyFraction, toMotionKeyFraction, type IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import { isMonotoneHermite } from "./isMonotoneHermite";

function n(value: number): IMotionKeyFraction {
  return toMotionKeyFraction(value);
}

describe("isMonotoneHermite", (): void => {
  test("a double root one third along a slope distinguishes changes smaller than a binary64 step", (): void => {
    // Mean slope 1/7 with endpoint rates 1/7 and 4/7 gives the exact
    // derivative (1 - 3u)^2 / 7. At u = 1/3, increasing the last rate
    // by e lowers the derivative by e/3. Decreasing it stays inside.
    const scale: bigint = 1n << 1100n;
    for (const direction of [-1n, 1n]) {
      const slope: IMotionKeyFraction = makeMotionKeyFraction(direction, 7n);
      for (const step of [-1n, 0n, 1n]) {
        const edge: IMotionKeyFraction = makeMotionKeyFraction(direction * (4n * scale + step), 7n * scale);
        assert.equal(isMonotoneHermite(slope, slope, edge), step <= 0n);
        assert.equal(isMonotoneHermite(slope, edge, slope), step <= 0n);
      }
    }
  });

  test("an endpoint at rest accepts three times the mean and refuses any excess", (): void => {
    const smallest: IMotionKeyFraction = n(Number.MIN_VALUE);
    const triple: IMotionKeyFraction = n(3 * Number.MIN_VALUE);
    const beyond: IMotionKeyFraction = n(4 * Number.MIN_VALUE);
    assert.equal(isMonotoneHermite(smallest, n(0), triple), true);
    assert.equal(isMonotoneHermite(smallest, n(0), beyond), false);
    assert.equal(isMonotoneHermite(smallest, beyond, n(0)), false);
  });

  test("admits tangents inside the Fritsch–Carlson region and its boundary", (): void => {
    assert.equal(isMonotoneHermite(n(1), n(1), n(1)), true);
    assert.equal(isMonotoneHermite(n(1), n(0), n(3)), true);
    // α = β = 3 meets φ = α - (2α + β - 3)² / (3(α + β - 2)) = 0.
    assert.equal(isMonotoneHermite(n(1), n(3), n(3)), true);
  });

  test("refuses tangents past the region or against the slope", (): void => {
    assert.equal(isMonotoneHermite(n(1), makeMotionKeyFraction(31n, 10n), makeMotionKeyFraction(31n, 10n)), false);
    assert.equal(isMonotoneHermite(n(1), n(-0.5), n(1)), false);
    assert.equal(isMonotoneHermite(n(1), n(4.5), n(0)), false);
  });

  test("mirrors a falling slope and requires flat tangents on a flat span", (): void => {
    assert.equal(isMonotoneHermite(n(-1), n(-3), n(-3)), true);
    assert.equal(isMonotoneHermite(n(-1), n(-3.1), n(-3.1)), false);
    assert.equal(isMonotoneHermite(n(0), n(0), n(0)), true);
    assert.equal(isMonotoneHermite(n(0), n(0), n(1e-300)), false);
  });
});
