import { AutoMovieEngineMotionTrajectory } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanForceExchangeSwing } from "./prepareHumanForceExchangeSwing";

/** A 60 kg body, 6 kg m² about its centre, its centre 0.9 m over the fulcrum. */
const BODY = { mass: 60, inertia: 6, radius: 0.9, gravity: 9.81 } as const;

/** The moment about the fulcrum, kg m², by the parallel-axis theorem. */
const MOMENT: number = BODY.inertia + BODY.mass * BODY.radius ** 2;

/** The gravitational stiffness M g r / I, per second squared. */
const K: number = (BODY.mass * BODY.gravity * BODY.radius) / MOMENT;

/** The integrator's step, seconds, and the release's bisection bracket. */
const STEP: number = AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
const BRACKET: number = STEP ** 2;

/** Classical Runge-Kutta's global error over the swing, (sqrt(K) h)⁴. */
const RK4: number = (Math.sqrt(K) * STEP) ** 4;

function within(value: number, expected: number, slack: number): boolean {
  return Math.abs(value - expected) <= slack;
}

test("swings over the fulcrum to a release at a right angle with its energy", () => {
  // Torque-free, θ'' = K sin θ, so ω² at π/2 is ω0² + 2 K cos θ0.
  const swing = prepareHumanForceExchangeSwing({ ...BODY, angle: 0.3, rate: 0.4 })!;
  const rate: number = Math.sqrt(0.16 + 2 * K * Math.cos(0.3));
  assert.deepEqual(swing.sample(0), { angle: 0.3, rate: 0.4 });
  const released = swing.sample(swing.release);
  assert.ok(within(released.angle, Math.PI / 2, rate * BRACKET + RK4));
  assert.ok(within(released.rate, rate, K * BRACKET + Math.sqrt(K) * RK4));
  // Past the release the reading holds.
  assert.deepEqual(swing.sample(swing.release + 2), released);
});

test("adds a pull's work to the swing while it drives", () => {
  // A 30 N m drive to past the release adds 2 τ / I (π/2 - θ0) to ω².
  const free = prepareHumanForceExchangeSwing({ ...BODY, angle: 0.3, rate: 0.4 })!;
  const driven = prepareHumanForceExchangeSwing({ ...BODY, angle: 0.3, rate: 0.4, torque: 30, end: 10 })!;
  const rate: number = Math.sqrt(0.16 + 2 * K * Math.cos(0.3) + 2 * (30 / MOMENT) * (Math.PI / 2 - 0.3));
  assert.ok(driven.release < free.release);
  assert.ok(within(driven.sample(driven.release).rate, rate, (K + 30 / MOMENT) * BRACKET + Math.sqrt(K) * RK4));
});

test("stalls a body that falls back with no pull to turn it", () => {
  assert.equal(prepareHumanForceExchangeSwing({ ...BODY, angle: -0.5, rate: 0.1 }), null);
});

test("reads the same swing in any order and from the same props", () => {
  const a = prepareHumanForceExchangeSwing({ ...BODY, angle: 0.3, rate: 0.4 })!;
  const b = prepareHumanForceExchangeSwing({ ...BODY, angle: 0.3, rate: 0.4 })!;
  const seconds: readonly number[] = [0, 0.15, 0.4, a.release];
  const forward = seconds.map((t) => a.sample(t));
  const reverse = [...seconds].reverse().map((t) => b.sample(t)).reverse();
  assert.equal(a.release, b.release);
  assert.deepEqual(reverse, forward);
});
