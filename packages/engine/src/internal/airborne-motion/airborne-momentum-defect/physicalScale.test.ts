import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { physicalScale } from "./physicalScale";

describe("physicalScale", (): void => {
  test("adds the absolute floor to the relative share of the momentum norm", (): void => {
    // 1 + 2 * |(3, 4, 0)| = 11.
    assert.equal(physicalScale({ x: 3, y: 4, z: 0 }, 2, 1), 11);
    assert.equal(physicalScale({ x: 0, y: 0, z: 0 }, 2, 0.25), 0.25);
  });

  test("stays finite for a momentum whose squared norm would overflow", (): void => {
    const scale: number = physicalScale({ x: 1e300, y: 1e300, z: 0 }, 0.5, 0);
    assert.ok(Math.abs(scale / (0.5e300 * Math.SQRT2) - 1) < 1e-15);
  });
});
