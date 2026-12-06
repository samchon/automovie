import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceBalanceIntegrate } from "./preparePhysicalStanceBalanceIntegrate";

describe("preparePhysicalStanceBalanceIntegrate", () => {
  // dt 1/120 s reads velocities whole (share 1); the integral gain is 0.15
  // and the bias is clamped to the 0.02 m margin.
  const integrate = preparePhysicalStanceBalanceIntegrate(1 / 120);
  const zero = { x: 0, y: 0, z: 0 };
  const result = (velocity: { x: number; y: number; z: number }, pressure: { x: number; y: number; z: number }) => ({
    force: zero,
    torque: zero,
    capture: zero,
    reference: zero,
    pressure,
    pivot: zero,
    clamped: false,
    center: zero,
    velocity,
    omega: 2,
  });
  const state = { bias: { x: 0, z: 0 }, acceleration: { x: 0, z: 0 } };

  test("integrates the pressure error against the measured pressure", () => {
    const next = integrate({ state, result: result({ x: 1, y: 0, z: 2 }, { x: 0.1, y: 0, z: 0 }), frozen: false, reset: false, real: { x: 0.05, y: 0, z: 0 } });
    assert.ok(Math.abs(next.bias.x - 0.15 * 0.05) < 1e-15);
    assert.equal(next.bias.z, 0);
    assert.deepEqual(next.velocity, { x: 1, z: 2 });
  });

  test("estimates the pressure from the centre less a / omega^2 without a measurement", () => {
    // a = (1 - 0) / dt = 120: the estimate is -120 / 4 = -30, far past the margin.
    const next = integrate({
      state: { ...state, velocity: { x: 0, z: 0 } },
      result: result({ x: 1, y: 0, z: 0 }, zero),
      frozen: false,
      reset: false,
    });
    assert.equal(next.acceleration.x, 120);
    assert.ok(Math.abs(Math.hypot(next.bias.x, next.bias.z) - 0.02) < 1e-15);
    assert.ok(next.bias.x > 0);
  });

  test("filters the acceleration by the step's share of the time constant", () => {
    const half = preparePhysicalStanceBalanceIntegrate(1 / 240)({
      state: { ...state, velocity: { x: 0, z: 0 } },
      result: result({ x: 1, y: 0, z: 0 }, zero),
      frozen: true,
      reset: false,
    });
    assert.equal(half.acceleration.x, 120);
  });

  test("holds the bias while frozen and clears it on reset", () => {
    const biased = { ...state, bias: { x: 0.01, z: -0.01 } };
    const input = { state: biased, result: result(zero, { x: 1, y: 0, z: 0 }) };
    assert.deepEqual(integrate({ ...input, frozen: true, reset: false }).bias, { x: 0.01, z: -0.01 });
    assert.deepEqual(integrate({ ...input, frozen: false, reset: true }).bias, { x: 0, z: 0 });
  });
});
