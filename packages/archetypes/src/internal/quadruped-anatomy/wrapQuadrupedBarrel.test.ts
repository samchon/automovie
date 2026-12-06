import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { wrapQuadrupedBarrel } from "./wrapQuadrupedBarrel";

describe("wrapQuadrupedBarrel", (): void => {
  test("lies on the ellipse (a cos t, b sin t) with no offset", (): void => {
    const section = { halfWidth: 0.3, halfDepth: 0.5 };
    for (const angle of [0, 0.4, Math.PI / 2, 2.5, -1]) {
      const point = wrapQuadrupedBarrel(section, angle, 0);
      assert.ok(Math.abs(point.across - 0.3 * Math.cos(angle)) < 1e-15);
      assert.ok(Math.abs(point.along - 0.5 * Math.sin(angle)) < 1e-15);
    }
  });

  test("grows a circle's radius by the offset", (): void => {
    const point = wrapQuadrupedBarrel({ halfWidth: 1, halfDepth: 1 }, Math.PI / 3, 0.25);
    assert.ok(Math.abs(point.across - 1.25 * Math.cos(Math.PI / 3)) < 1e-15);
    assert.ok(Math.abs(point.along - 1.25 * Math.sin(Math.PI / 3)) < 1e-15);
  });

  test("stands the offset off the oval along its normal", (): void => {
    const section = { halfWidth: 0.3, halfDepth: 0.5 };
    const angle: number = 0.7;
    const on = wrapQuadrupedBarrel(section, angle, 0);
    const off = wrapQuadrupedBarrel(section, angle, 0.02);
    const dx: number = off.across - on.across;
    const dy: number = off.along - on.along;
    assert.ok(Math.abs(Math.hypot(dx, dy) - 0.02) < 1e-15);
    // The tangent (-a sin t, b cos t) is perpendicular to the offset.
    assert.ok(Math.abs(-0.3 * Math.sin(angle) * dx + 0.5 * Math.cos(angle) * dy) < 1e-15);
  });
});
