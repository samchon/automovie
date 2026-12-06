import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normQuadrupedBarrel } from "./normQuadrupedBarrel";
import { surfaceQuadrupedBarrel } from "./surfaceQuadrupedBarrel";

describe("surfaceQuadrupedBarrel", (): void => {
  const section = { halfWidth: 0.25, halfDepth: 0.5 };
  const lateral = { x: 1, y: 0, z: 0 };

  test("leaves at the half-width across and the half-depth down, normal along the ray", (): void => {
    assert.deepEqual(surfaceQuadrupedBarrel(section, lateral, { x: -1, y: 0, z: 0 }), { reach: 0.25, normal: { x: -1, y: 0, z: 0 } });
    assert.deepEqual(surfaceQuadrupedBarrel(section, lateral, { x: 0, y: -1, z: 0 }), { reach: 0.5, normal: { x: 0, y: -1, z: 0 } });
  });

  test("leaves on the oval with the ellipse's gradient as the normal", (): void => {
    const direction = { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 };
    const side = surfaceQuadrupedBarrel(section, lateral, direction);
    const point = { x: side.reach * direction.x, y: side.reach * direction.y, z: 0 };
    assert.ok(Math.abs(normQuadrupedBarrel(section, point, lateral) - 1) < 1e-15);
    // (x / a², y / b²), normalized.
    const gx: number = point.x / 0.0625;
    const gy: number = point.y / 0.25;
    const g: number = Math.hypot(gx, gy);
    assert.ok(Math.abs(side.normal.x - gx / g) < 1e-15);
    assert.ok(Math.abs(side.normal.y - gy / g) < 1e-15);
    assert.equal(side.normal.z, 0);
  });
});
