import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFitTargetsAcross } from "./humanFitTargetsAcross";

function dot(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

describe("humanFitTargetsAcross", () => {
  const normals = [
    { x: 0, y: 0, z: 2 },
    { x: 3, y: -4, z: 0 },
    { x: 1, y: 1, z: 1 },
    { x: -0.2, y: 5, z: 0.1 },
  ];
  for (const normal of normals)
    test(`spans the plane across (${normal.x}, ${normal.y}, ${normal.z}) with a right-handed orthonormal pair`, () => {
      const n = Math.hypot(normal.x, normal.y, normal.z);
      const unit = { x: normal.x / n, y: normal.y / n, z: normal.z / n };
      const [u, v] = humanFitTargetsAcross(normal);
      assert.ok(Math.abs(dot(u, u) - 1) <= 1e-12);
      assert.ok(Math.abs(dot(v, v) - 1) <= 1e-12);
      assert.ok(Math.abs(dot(u, v)) <= 1e-12);
      assert.ok(Math.abs(dot(u, unit)) <= 1e-12);
      assert.ok(Math.abs(dot(v, unit)) <= 1e-12);
      // n x u = v, so (u, v, n) is right-handed: (u x v) . n = 1.
      const w = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
      assert.ok(Math.abs(dot(w, unit) - 1) <= 1e-12);
    });
});
