import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointsQuadrupedBarrel } from "./pointsQuadrupedBarrel";

describe("pointsQuadrupedBarrel", (): void => {
  const section = { halfWidth: 0.3, halfDepth: 0.4 };

  test("samples two four-ring ends of 32 vertices and closes each with a pole", (): void => {
    const points = pointsQuadrupedBarrel(section, 1);
    assert.equal(points.length, 2 * 4 * 32 + 2);
    assert.deepEqual(points[points.length - 2], { x: 0, y: -0.9, z: 0 });
    assert.deepEqual(points[points.length - 1], { x: 0, y: 0.9, z: 0 });
  });

  test("lays every vertex on the capsule's half-ellipsoid ends and cylinder rims", (): void => {
    for (const point of pointsQuadrupedBarrel(section, 1).slice(0, -2)) {
      const cap: number = Math.max(0, Math.abs(point.y) - 0.5);
      const scaled: number = Math.hypot(point.x / 0.3, point.z / 0.4, cap / 0.4);
      assert.ok(Math.abs(scaled - 1) < 1e-14, `${point.x}, ${point.y}, ${point.z}`);
    }
  });

  test("holds the exact flanks, back and belly on both cylinder rims", (): void => {
    const points = pointsQuadrupedBarrel(section, 1);
    for (const start of [0, 4 * 32]) {
      assert.deepEqual(points[start], { x: 0.3, y: start === 0 ? -0.5 : 0.5, z: 0 });
      assert.equal(points[start + 8]?.z, 0.4);
      assert.equal(points[start + 16]?.x, -0.3);
      assert.equal(points[start + 24]?.z, -0.4);
    }
  });
});
