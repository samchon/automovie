import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { acrossQuadrupedBarrel } from "./acrossQuadrupedBarrel";

describe("acrossQuadrupedBarrel", (): void => {
  test("follows the ellipse x = a √(1 - (y / b)²) at either sign of the rise", (): void => {
    const section = { halfWidth: 3, halfDepth: 5 };
    assert.equal(acrossQuadrupedBarrel(section, 0), 3);
    for (const rise of [3, -3])
      assert.ok(Math.abs(acrossQuadrupedBarrel(section, rise) - 2.4) < 1e-15);
    for (const rise of [4, -4])
      assert.ok(Math.abs(acrossQuadrupedBarrel(section, rise) - 1.8) < 1e-15);
  });

  test("is zero at and beyond the back and the belly", (): void => {
    const section = { halfWidth: 3, halfDepth: 5 };
    for (const rise of [5, -5, 5.5, -50])
      assert.equal(acrossQuadrupedBarrel(section, rise), 0);
  });
});
