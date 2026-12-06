import { AutoMovieEngineMotionOscillator } from "@automovie/engine";
import type {
  IAutoMovieMotionOscillator,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The free damped oscillator reads the exact solution of `x'' + 2ζω x' + ω² x =
 * 0` at any elapsed time, and its peak names the turning point of a release
 * from rest.
 *
 * Scenarios:
 *
 * 1. Underdamped (3 Hz, ζ = 0.7) from a displacement and a rate, the state at
 *    0.05, 0.2 and 0.6 s equals `e^(-ζωt)(x0 cos ω_d t + (v0 + ζω x0) sin(ω_d
 *    t) / ω_d)` and its derivative, per axis.
 * 2. Critically damped from rest with a unit rate, the displacement is `t
 *    e^(-ωt)`; overdamped (ζ = 2), `(e^(s₁t) - e^(s₂t)) / (s₁ - s₂)`.
 * 3. The peak of each regime is where the rate of a unit release returns to zero,
 *    and its reach is the displacement there: `atan2(ω_d, ζω) / ω_d`, `1 / ω`
 *    (reach `1 / (e ω)`) and `ln(s₂ / s₁) / (s₁ - s₂)`.
 * 4. Advancing in two steps equals advancing once, so a read never depends on the
 *    step it is taken at.
 * 5. A frequency that is not positive or a negative damping ratio throws.
 * 6. Settling follows the slow pole. An undamped spring never settles.
 *    Strong damping keeps both distinct real poles in the peak and decay.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the three damping regimes, the peak and the step independence.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public owner's advance and peak and compares them with the textbook solutions.
 * @evidence contracts/development/testing.md#independent-expectations Every expected value is written from the closed-form solution of the oscillator equation, not from the engine kernel.
 */
export function test_engine_motion_oscillator(): void {
  const frequency: number = 3;
  const w: number = 2 * Math.PI * frequency;

  // 1. Underdamped from (x0, v0).
  const zeta: number = 0.7;
  const wd: number = w * Math.sqrt(1 - zeta * zeta);
  const x0: IAutoMovieVector3 = { x: 0.1, y: -0.05, z: 0 };
  const v0: IAutoMovieVector3 = { x: -1, y: 2, z: 0.5 };
  function prepareUnder(
    a: number,
    b: number,
  ): (t: number) => readonly [number, number] {
    const k: number = (b + zeta * w * a) / wd;
    return (t: number): readonly [number, number] => {
      const e: number = Math.exp(-zeta * w * t);
      const c: number = Math.cos(wd * t);
      const s: number = Math.sin(wd * t);
      return [
        e * (a * c + k * s),
        e * (-zeta * w * (a * c + k * s) + (-a * wd * s + k * wd * c)),
      ];
    };
  }
  const read: (t: number) => IAutoMovieMotionOscillator.IState =
    AutoMovieEngineMotionOscillator.prepareAdvance({
      frequency,
      damping: zeta,
      state: { value: x0, rate: v0 },
    });
  const xAt = prepareUnder(x0.x, v0.x);
  const yAt = prepareUnder(x0.y, v0.y);
  const zAt = prepareUnder(x0.z, v0.z);
  for (const t of [0.2, 0, 0.6, 0.05, 0.2]) {
    const state: IAutoMovieMotionOscillator.IState = read(t);
    const x: readonly [number, number] = xAt(t);
    const y: readonly [number, number] = yAt(t);
    const z: readonly [number, number] = zAt(t);
    TestValidator.predicate(
      `the underdamped state at ${t} s is the closed form`,
      vclose(state.value, { x: x[0], y: y[0], z: z[0] }, 1e-12) &&
        vclose(state.rate, { x: x[1], y: y[1], z: z[1] }, 1e-10),
    );
  }

  // 2. Critical and overdamped unit releases.
  const unit: IAutoMovieMotionOscillator.IState = {
    value: { x: 0, y: 0, z: 0 },
    rate: { x: 1, y: 0, z: 0 },
  };
  const t: number = 0.13;
  const critical: number = AutoMovieEngineMotionOscillator.prepareAdvance({
    frequency,
    damping: 1,
    state: unit,
  })(t).value.x;
  const split: number = w * Math.sqrt(3);
  const s1: number = -2 * w + split;
  const s2: number = -2 * w - split;
  const over: number = AutoMovieEngineMotionOscillator.prepareAdvance({
    frequency,
    damping: 2,
    state: unit,
  })(t).value.x;
  TestValidator.predicate(
    "critical and overdamped releases are their closed forms",
    nclose(critical, t * Math.exp(-w * t), 1e-12) &&
      nclose(over, (Math.exp(s1 * t) - Math.exp(s2 * t)) / (s1 - s2), 1e-12),
  );

  // 3. The peak of each regime.
  const underTime: number = Math.atan2(wd, zeta * w) / wd;
  const overTime: number = Math.log(s2 / s1) / (s1 - s2);
  const expected: readonly {
    damping: number;
    time: number;
    reach: number;
  }[] = [
    { damping: 0, time: Math.PI / (2 * w), reach: 1 / w },
    {
      damping: zeta,
      time: underTime,
      reach: (Math.exp(-zeta * w * underTime) * Math.sin(wd * underTime)) / wd,
    },
    { damping: 1, time: 1 / w, reach: 1 / (Math.E * w) },
    {
      damping: 2,
      time: overTime,
      reach: (Math.exp(s1 * overTime) - Math.exp(s2 * overTime)) / (s1 - s2),
    },
  ];
  for (const row of expected) {
    const peak: IAutoMovieMotionOscillator.IPeak =
      AutoMovieEngineMotionOscillator.peak({ frequency, damping: row.damping });
    const there: IAutoMovieMotionOscillator.IState =
      AutoMovieEngineMotionOscillator.prepareAdvance({
        frequency,
        damping: row.damping,
        state: unit,
      })(row.time);
    TestValidator.predicate(
      `the peak at damping ${row.damping} is the unit release's turning point`,
      nclose(peak.time, row.time, 1e-12) &&
        nclose(there.rate.x, 0, 1e-12) &&
        nclose(there.value.x, row.reach, 1e-12) &&
        nclose(peak.reach, row.reach, 1e-12),
    );
  }

  // 4. Two steps equal one.
  const half: IAutoMovieMotionOscillator.IState = read(0.17);
  const twice: IAutoMovieMotionOscillator.IState =
    AutoMovieEngineMotionOscillator.prepareAdvance({
      frequency,
      damping: zeta,
      state: half,
    })(0.23);
  const once: IAutoMovieMotionOscillator.IState = read(0.4);
  TestValidator.predicate(
    "advancing in two steps equals advancing once",
    vclose(twice.value, once.value, 1e-12) &&
      vclose(twice.rate, once.rate, 1e-10),
  );

  // 6. The settling time: the slowest exponential within 2 % of its start.
  TestValidator.predicate(
    "the settling time is the slowest exponential's decay to the share",
    nclose(
      AutoMovieEngineMotionOscillator.settling({
        frequency,
        damping: zeta,
        share: 0.02,
      }),
      Math.log(50) / (zeta * w),
      1e-12,
    ) &&
      nclose(
        AutoMovieEngineMotionOscillator.settling({
          frequency,
          damping: 2,
          share: 0.02,
        }),
        Math.log(50) / -s1,
        1e-12,
      ) &&
      AutoMovieEngineMotionOscillator.settling({
        frequency,
        damping: 0,
        share: 0.02,
      }) === Infinity,
  );

  // Choose roots −r and −1/r with angular frequency 1.
  const r: number = 2 ** 28;
  const strong: IAutoMovieMotionOscillator.ISpring = {
    frequency: 1 / (2 * Math.PI),
    damping: (r + 1 / r) / 2,
  };
  const strongTime: number = (2 * Math.log(r)) / (r - 1 / r);
  const strongPeak: IAutoMovieMotionOscillator.IPeak =
    AutoMovieEngineMotionOscillator.peak(strong);
  const coast: IAutoMovieMotionOscillator.IState =
    AutoMovieEngineMotionOscillator.prepareAdvance({ ...strong, state: unit })(
      r,
    );
  TestValidator.predicate(
    "strong damping retains the slow pole",
    nclose(strongPeak.time, strongTime, 1e-20) &&
      nclose(strongPeak.reach, Math.exp(-strongTime / r) / r, 1e-21) &&
      nclose(coast.value.x, Math.exp(-1) / (r - 1 / r), 1e-21) &&
      nclose(
        AutoMovieEngineMotionOscillator.settling({ ...strong, share: 0.02 }) /
          r,
        Math.log(50),
        1e-12,
      ),
  );

  for (const [spring, message] of [
    [{ frequency: 0, damping: 0.5 }, "frequency 0 Hz"],
    [{ frequency: 2, damping: -0.1 }, "damping ratio -0.1"],
  ] as const)
    TestValidator.predicate(
      message,
      throwsError(
        () =>
          AutoMovieEngineMotionOscillator.prepareAdvance({
            ...spring,
            state: unit,
          }),
        message,
      ) &&
        throwsError(
          () => AutoMovieEngineMotionOscillator.peak(spring),
          message,
        ) &&
        throwsError(
          () =>
            AutoMovieEngineMotionOscillator.settling({
              ...spring,
              share: 0.02,
            }),
          message,
        ),
    );
}
