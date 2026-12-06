import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hipPhysicalStanceHipReach } from "./hipPhysicalStanceHipReach";

describe("hipPhysicalStanceHipReach", () => {
  const base = { torque: 100, inertia: 4, angle: 0.25, mass: 50, gravity: 10, omega: 3 };

  test("is the bang-bang hip shift tau / (m g) (1 - e^(-omega t/2))^2", () => {
    // t/2 = sqrt(theta I / tau) = 0.1.
    const expected: number = 0.2 * (1 - Math.exp(-0.3)) ** 2;
    assert.ok(Math.abs(hipPhysicalStanceHipReach(base) - expected) < 1e-15);
  });

  test("reaches nothing without torque, inertia or range", () => {
    assert.equal(hipPhysicalStanceHipReach({ ...base, torque: 0 }), 0);
    assert.equal(hipPhysicalStanceHipReach({ ...base, inertia: 0 }), 0);
    assert.equal(hipPhysicalStanceHipReach({ ...base, angle: 0 }), 0);
  });
});

describe("hipPhysicalStanceHipReach against a flywheel", () => {
  // Pratt et al. 2006: xi' = omega (xi - p - tau(t) / (m g)) with tau bang-bang
  // over T1 = sqrt(theta I / tau) each way, integrated exactly per 1 ms step.
  // The Human's sagittal hip: 320 N m, 7.8 kg m^2, 0.25 rad, 78.5 kg, omega 3.21.
  const input = { torque: 320, inertia: 7.8, angle: 0.25, mass: 78.5, gravity: 9.81, omega: 3.21 };
  const half: number = Math.sqrt((input.angle * input.inertia) / input.torque);
  const steps: number = Math.ceil(half / 0.001);
  const h: number = half / steps;
  const flywheel = (excess: number): number => {
    let e: number = excess;
    for (let i: number = 0; i < 2 * steps; i++) {
      const offset: number = ((i < steps ? 1 : -1) * input.torque) / (input.mass * input.gravity);
      e = offset + (e - offset) * Math.exp(input.omega * h);
    }
    return e;
  };

  test("returns 0.9 of the reach to the edge and loses 1.1 of it", () => {
    const reach: number = hipPhysicalStanceHipReach(input);
    assert.ok(Math.abs(reach - 0.0204) < 5e-4);
    assert.ok(flywheel(0.9 * reach) < 0);
    assert.ok(flywheel(1.1 * reach) > 0);
  });
});
