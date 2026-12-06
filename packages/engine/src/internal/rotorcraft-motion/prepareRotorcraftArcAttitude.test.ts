import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRotorcraftArcAttitude } from "./prepareRotorcraftArcAttitude";

describe("prepareRotorcraftArcAttitude", (): void => {
  test("recovers pitch angular rate, body torque, and conservative moment slope from affine lift", (): void => {
    // Heading 0 (+Z forward, +X left): lift = (0, 10, 0), jerk = (0, 0, 5).
    // At t = 0, up = (0, 1, 0) with y.rate = (0, 0, 0.5), y.acceleration = (0, -0.25, 0).
    // Cross(y.value, y.rate) = (0.5, 0, 0) -> world angular velocity rate = (0.5, 0, 0) rad/s!
    const attitude = prepareRotorcraftArcAttitude(
      { x: 0, y: 10, z: 0 },
      { x: 0, y: 0, z: 5 },
      0,
    );
    const at0 = attitude.at(0);
    const q = at0.rotation();
    assert.ok(Math.abs(q.x) <= 1e-15 && Math.abs(q.y) <= 1e-15 && Math.abs(q.z) <= 1e-15 && Math.abs(q.w - 1) <= 1e-15);
    assert.ok(Math.abs(at0.rate.x - 0.5) <= 1e-15);
    assert.ok(Math.abs(at0.rate.y) <= 1e-15 && Math.abs(at0.rate.z) <= 1e-15);

    // At t = 0, angular acceleration is purely zero by symmetry of (0, 10, 5t), and omega = (0.5, 0, 0) lies on a principal axis -> moment = 0.
    const inertia = { x: 2, y: 3, z: 4 };
    const m0 = at0.moment(inertia);
    assert.ok(Math.hypot(m0.x, m0.y, m0.z) <= 1e-15);

    // Finite-difference torque slope between t = 0 and t = 0.1 must stay bounded by momentSlope(0, 0.1, 4).
    const m1 = attitude.at(0.1).moment(inertia);
    const observedSlope: number = Math.hypot(m1.x - m0.x, m1.y - m0.y, m1.z - m0.z) / 0.1;
    const bound: number = attitude.momentSlope(0, 0.1, 4);
    assert.ok(bound > 0 && observedSlope <= bound, `observed=${observedSlope} vs bound=${bound}`);
  });
});
