import {
  AutoMovieEnginePhysicalAngularMomentumIntegrator as Integrator,
} from "@automovie/engine";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

const zero = { x: 0, y: 0 };
const resting: Omit<Integrator.IInput, "state"> = {
  desiredVelocity: zero,
  velocity: { x: 0.03, y: 0.02 },
  error: { x: 0.02, y: -0.01 },
};

describe("prepareAdvance", () => {
  it("latches at low speed, integrates each update, and clears when the plan moves", () => {
    const advance = Integrator.prepareAdvance({ dt: 0.01 });
    const initial: Integrator.IState = { stuck: false, integral: zero };
    const fast = { x: 0.1, y: 0 };
    assert.deepEqual(Integrator.create(), initial);
    assert.deepEqual(advance({ ...resting, state: initial, velocity: fast }), initial);
    const first = advance({ ...resting, state: initial });
    assert.deepEqual(first, { stuck: true, integral: { x: 0.0004, y: -0.0002 } });
    const held = advance({ ...resting, state: first, velocity: fast });
    assert.deepEqual(held, { stuck: true, integral: { x: 0.0008, y: -0.0004 } });
    assert.deepEqual(
      advance({ ...resting, state: held, desiredVelocity: { x: 0.05, y: 0.05 } }),
      initial,
    );
    assert.deepEqual(Integrator.reset(held), { stuck: false, integral: held.integral });
  });

  it("leaks and clamps the integral with the declared gains", () => {
    const input: Integrator.IInput = {
      ...resting,
      error: zero,
      state: { stuck: true, integral: { x: 0.03, y: 0.04 } },
    };
    const leaking = Integrator.prepareAdvance({ dt: 0.5, gains: { leak: 0.25 } });
    const clamped = Integrator.prepareAdvance({ dt: 0.5, gains: { maximum: 0.01 } });
    assert.deepEqual(leaking(input).integral, { x: 0.015, y: 0.02 });
    const result = clamped(input).integral;
    assert.ok(Math.abs(result.x - 0.006) <= 1e-15);
    assert.ok(Math.abs(result.y - 0.008) <= 1e-15);
  });

  it("keeps a zero integral with disabled feedback or negligible gain", () => {
    const state: Integrator.IState = { stuck: true, integral: { x: 0.04, y: 0 } };
    for (const gains of [{ smart: false }, { ki: 1e-11 }]) {
      const advance = Integrator.prepareAdvance({ dt: 0.01, gains });
      assert.deepEqual(advance({ ...resting, state }), { stuck: true, integral: zero });
    }
  });
});
