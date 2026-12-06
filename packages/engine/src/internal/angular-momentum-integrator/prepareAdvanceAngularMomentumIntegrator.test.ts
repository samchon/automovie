import type { AutoMovieEnginePhysicalAngularMomentumIntegrator } from "../../physics/AutoMovieEnginePhysicalAngularMomentumIntegrator";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAdvanceAngularMomentumIntegrator } from "./prepareAdvanceAngularMomentumIntegrator";

const STILL: AutoMovieEnginePhysicalAngularMomentumIntegrator.IInput = {
  state: { stuck: false, integral: { x: 0.5, y: -0.25 } },
  desiredVelocity: { x: 0, y: 0 },
  velocity: { x: 0, y: 0 },
  error: { x: 0.1, y: 0.2 },
};

describe("prepareAdvanceAngularMomentumIntegrator", () => {
  test("adds K_i·dt·error to the leaked integral once stuck (Zulu gains)", () => {
    // Zulu: ki = 2, leak = 1 → integral + 2·0.01·error.
    const next = prepareAdvanceAngularMomentumIntegrator({ dt: 0.01 })(STILL);
    assert.equal(next.stuck, true);
    assert.ok(Math.abs(next.integral.x - (0.5 + 0.002)) < 1e-15);
    assert.ok(Math.abs(next.integral.y - (-0.25 + 0.004)) < 1e-15);
  });

  test("leaks the integral by leak^dt", () => {
    const next = prepareAdvanceAngularMomentumIntegrator({
      dt: 0.5,
      gains: { leak: 0.25, ki: 1e-3 },
    })({ ...STILL, error: { x: 0, y: 0 } });
    // 0.25^0.5 = 0.5.
    assert.ok(Math.abs(next.integral.x - 0.25) < 1e-15);
    assert.ok(Math.abs(next.integral.y + 0.125) < 1e-15);
  });

  test("clears the integral while a step is commanded", () => {
    const next = prepareAdvanceAngularMomentumIntegrator({ dt: 0.01 })({
      ...STILL,
      state: { stuck: true, integral: { x: 1, y: 1 } },
      desiredVelocity: { x: 0.05, y: 0.05 },
    });
    assert.deepEqual(next, { stuck: false, integral: { x: 0, y: 0 } });
  });

  test("keeps a latched stuck flag while the body moves", () => {
    const advance = prepareAdvanceAngularMomentumIntegrator({ dt: 0.01 });
    const moving: AutoMovieEnginePhysicalAngularMomentumIntegrator.IInput = {
      ...STILL,
      velocity: { x: 0.3, y: 0 },
    };
    assert.deepEqual(advance(moving), { stuck: false, integral: { x: 0, y: 0 } });
    assert.equal(advance({ ...moving, state: { ...moving.state, stuck: true } }).stuck, true);
  });

  test("integrates nothing when not smart", () => {
    const next = prepareAdvanceAngularMomentumIntegrator({ dt: 0.01, gains: { smart: false } })(STILL);
    assert.deepEqual(next, { stuck: true, integral: { x: 0, y: 0 } });
  });

  test("holds the integral within the maximum length", () => {
    const next = prepareAdvanceAngularMomentumIntegrator({
      dt: 1,
      gains: { maximum: 0.5 },
    })({ ...STILL, state: { stuck: true, integral: { x: 3, y: 4 } }, error: { x: 0, y: 0 } });
    assert.ok(Math.abs(next.integral.x - 0.3) < 1e-15);
    assert.ok(Math.abs(next.integral.y - 0.4) < 1e-15);
  });

  test("zeroes the integral at a vanishing gain", () => {
    const next = prepareAdvanceAngularMomentumIntegrator({ dt: 0.01, gains: { ki: 0 } })(STILL);
    assert.deepEqual(next, { stuck: true, integral: { x: 0, y: 0 } });
  });
});
