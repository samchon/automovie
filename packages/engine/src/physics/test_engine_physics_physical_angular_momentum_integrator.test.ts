import { AutoMovieEnginePhysicalAngularMomentumIntegrator } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_physical_angular_momentum_integrator(): void {
  const integrator = AutoMovieEnginePhysicalAngularMomentumIntegrator;
  const still = { x: 0, y: 0 };
  const slow = { x: 0.03, y: 0.02 };
  const fast = { x: 0.1, y: 0 };
  const error = { x: 0.02, y: -0.01 };
  function step(
    state: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState,
    desiredVelocity: { x: number; y: number },
    velocity: { x: number; y: number },
    e: { x: number; y: number } = error,
    gains: Partial<AutoMovieEnginePhysicalAngularMomentumIntegrator.IGains> = {},
    dt: number = 0.01,
  ): AutoMovieEnginePhysicalAngularMomentumIntegrator.IState {
    return integrator.prepareAdvance({ dt, gains })({
      state,
      desiredVelocity,
      velocity,
      error: e,
    });
  }
  function close(
    title: string,
    actual: { x: number; y: number },
    expected: { x: number; y: number },
  ): void {
    assert.ok(
      Math.abs(actual.x - expected.x) < INTEGRAL_ROUNDING &&
        Math.abs(actual.y - expected.y) < INTEGRAL_ROUNDING,
      `${title}: ${JSON.stringify(actual)} vs ${JSON.stringify(expected)}`,
    );
  }

  // 1. A moving plan clears everything.
  const held: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState = {
    stuck: true,
    integral: { x: 0.01, y: 0.01 },
  };
  assert.deepEqual(
    step(held, { x: 0.05, y: 0.05 }, still),
    {
    stuck: false,
    integral: { x: 0, y: 0 },
},
    "moving plan",
  );

  // 2. Stuck at rest: K_i dt e per update.
  const once: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState = step(
    integrator.create(),
    still,
    slow,
  );
  assert.deepEqual(once.stuck, true, "stuck");
  close("one update", once.integral, {
    x: 2 * 0.01 * 0.02,
    y: 2 * 0.01 * -0.01,
  });
  const twice: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState = step(
    once,
    still,
    slow,
  );
  close("two updates", twice.integral, {
    x: 2 * 2 * 0.01 * 0.02,
    y: 2 * 2 * 0.01 * -0.01,
  });

  // 3. A fast centre of mass keeps it stuck.
  const thrice: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState = step(
    twice,
    still,
    fast,
  );
  assert.deepEqual(thrice.stuck, true, "still stuck");
  close("three updates", thrice.integral, {
    x: 3 * 2 * 0.01 * 0.02,
    y: 3 * 2 * 0.01 * -0.01,
  });

  // 4. A fast centre of mass from new: not stuck.
  assert.deepEqual(
    step(integrator.create(), still, fast),
    {
    stuck: false,
    integral: { x: 0, y: 0 },
},
    "fast new",
  );

  // 5. The smart integrator off.
  assert.deepEqual(
    step(integrator.create(), still, slow, error, { smart: false }),
    {
    stuck: true,
    integral: { x: 0, y: 0 },
},
    "smart off",
  );

  // 6. Leak, clamp and the gain cut.
  const old: AutoMovieEnginePhysicalAngularMomentumIntegrator.IState = {
    stuck: true,
    integral: { x: 0.04, y: 0 },
  };
  close(
    "leak",
    step(old, still, slow, { x: 0, y: 0 }, { leak: 0.25 }, 0.5).integral,
    { x: 0.02, y: 0 },
  );
  close(
    "clamp",
    step(
      { stuck: true, integral: { x: 0.03, y: 0.04 } },
      still,
      slow,
      { x: 0, y: 0 },
      { maximum: 0.01 },
    ).integral,
    { x: 0.006, y: 0.008 },
  );
  assert.deepEqual(
    step(old, still, slow, error, { ki: 1e-11 }).integral,
    { x: 0, y: 0 },
    "gain cut",
  );

  // 7. Reset and create.
  assert.deepEqual(
    integrator.reset(twice),
    {
    stuck: false,
    integral: twice.integral,
},
    "reset",
  );
  assert.deepEqual(
    integrator.create(),
    {
    stuck: false,
    integral: { x: 0, y: 0 },
},
    "create",
  );
}

/**
 * The rounding of a few double operations on integrals of order a millimetre:
 * half an ulp of 1e-3 is about 1e-19, so a short chain stays under 1e-15.
 */
const INTEGRAL_ROUNDING: number = 1e-15;
