import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAxisAngle } from "../rotation/quaternion";
import { prepareAirborneTakeoffJacobian } from "./prepareAirborneTakeoffJacobian";

describe("prepareAirborneTakeoffJacobian", (): void => {
  test("maps root-frame body tangents to exact Euler-chart angle rates [phi', theta', psi']", (): void => {
    // Frame turned +90° about +Y: inverse maps root (+1, 0, 0) -> (0, 0, 1) and root (0, 0, -1) -> (1, 0, 0).
    const yaw90 = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const jacobian = prepareAirborneTakeoffJacobian(yaw90);

    const end = { somersault: 0.4, tilt: Math.PI / 6, twist: Math.PI / 3 };
    // Root eta0 = (0, 0, -1) -> frame v0 = (1, 0, 0):
    // phi' = cos(pi/3) / cos(pi/6) = 0.5 / (sqrt(3)/2) = 1 / sqrt(3),
    // theta' = -sin(pi/3) = -sqrt(3)/2,
    // psi' = 0 + sin(pi/6) * (1 / sqrt(3)) = 0.5 / sqrt(3).
    // Root eta1 = (0, 2, 0) -> frame v1 = (0, 2, 0): phi' = 0, theta' = 0, psi' = 2.
    const rows = jacobian(end, [
      { x: 0, y: 0, z: -1 },
      { x: 0, y: 2, z: 0 },
    ]);

    assert.equal(rows.length, 3);
    assert.ok(Math.abs(rows[0]![0]! - 1 / Math.sqrt(3)) <= 1e-12);
    assert.ok(Math.abs(rows[1]![0]! + Math.sqrt(3) / 2) <= 1e-12);
    assert.ok(Math.abs(rows[2]![0]! - 0.5 / Math.sqrt(3)) <= 1e-12);

    assert.ok(Math.abs(rows[0]![1]!) <= 1e-15);
    assert.ok(Math.abs(rows[1]![1]!) <= 1e-15);
    assert.ok(Math.abs(rows[2]![1]! - 2) <= 1e-15);
  });
});
