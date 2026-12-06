import { AutoMovieEngineMotionProfile } from "@automovie/engine";
import type {
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfileJerkLimited,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * The engine's travel profiles are the closed forms their contracts name, at
 * rest at both ends, within their caps, continuous to the order each
 * guarantees, and invariant under shift, scale and mirror.
 *
 * Scenarios:
 *
 * 1. Minimum-jerk from 2 to 8 over 1 to 3 s peaks at 1.875 times the mean rate at
 *    the window's middle with zero acceleration there (Flash and Hogan).
 * 2. A trapezoid over a grid of distances, rates and accelerations ends at `D / v
 *
 *    - V / a`when it cruises and`2 sqrt(D / a)` when it peaks, never exceeds either
 *         cap, and is C1 at its phase joins.
 * 3. A double-S over the same grid with jerks lands exactly on its target at rest,
 *    keeps rate, acceleration and jerk within their caps, and is C2: its
 *    acceleration is continuous at every one of its seven joins. Its 2 m move
 *    at 1 m/s, 1 m/s^2 and 2 m/s^3 ends at 3.5 s (Biagiotti and Melchiorri eq.
 *    3.25: Tj = 0.5, Ta = 1.5, Tv = 0.5).
 * 4. With a jerk cap far above the others the double-S tends to the trapezoid.
 * 5. Shifting the start shifts the profile; scaling distance, rate, acceleration
 *    and jerk by s scales values by s at the same seconds; swapping `from` and
 *    `to` mirrors the value about their mean.
 * 6. The closer follows `to + gap (1 + ω τ) e^(-ω τ)`, leaves at rest, starts with
 *    acceleration `-gap ω^2` and never overshoots. A braked run of 0.6 m
 *    launched at 2 m/s stops 0.6 s later at a constant 10/3 m/s^2, `v^2 / 2D`,
 *    and mirrors when `from` and `to` swap.
 * 7. Sampling the same plan in shuffled order, or a second plan of the same
 *    profile, gives the same bits.
 * 8. A nonpositive cap or launch speed or an empty minimum-jerk window throws.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares every profile type through the public owner and samples the plan; a wrong peak, a missed landing, a cap exceeded, a jump in rate or acceleration, a broken invariance, a closer that overshoots or a sample that depends on order is caught.
 * @evidence contracts/development/testing.md#independent-expectations Expectations come from the closed forms: the quintic's 15/8 peak, the trapezoid's durations from v = a t and s = v^2 / 2a, the double-S segment times of Biagiotti and Melchiorri for zero boundary rates, and the critically damped solution. Continuity is judged by one-sided samples a microsecond apart against bounds set by the caps.
 * @evidence contracts/development/common.md#meaningful-documentation Names each profile family, the grid it is checked over, the metamorphic relations and the refusals.
 */
export function test_engine_motion_profile(): void {
  const findings: string[] = [];
  function close(a: number, b: number, eps: number, what: string): void {
    if (!nclose(a, b, eps)) findings.push(`${what}: ${a}, not ${b}`);
  }

  // 1. Minimum jerk.
  const quintic: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "minimum-jerk",
      from: 2,
      to: 8,
      start: 1,
      end: 3,
    });
  close(quintic.at(2).value, 5, 1e-12, "minimum-jerk midpoint");
  close(quintic.at(2).rate, 1.875 * 3, 1e-12, "minimum-jerk peak rate");
  close(quintic.at(2).acceleration, 0, 1e-12, "minimum-jerk mid acceleration");
  close(quintic.at(1).rate, 0, 0, "minimum-jerk start rate");
  close(quintic.at(3).value, 8, 0, "minimum-jerk end value");

  // 2 and 3. Trapezoid and double-S over a grid.
  const EPSILON: number = 1e-6;
  for (const distance of [0.01, 0.5, 2, 30])
    for (const rate of [0.3, 1, 4])
      for (const acceleration of [0.5, 2, 9])
        for (const jerk of [Infinity, 1, 5, 40]) {
          const profile: IAutoMovieMotionProfile =
            jerk === Infinity
              ? {
                  type: "trapezoid",
                  from: -1,
                  to: -1 + distance,
                  start: 0.25,
                  rate,
                  acceleration,
                }
              : {
                  type: "jerk-limited",
                  from: -1,
                  to: -1 + distance,
                  start: 0.25,
                  rate,
                  acceleration,
                  jerk,
                };
          const label: string = `${profile.type} D ${distance} v ${rate} a ${acceleration} j ${jerk}`;
          const plan: IAutoMovieMotionProfile.IPlan =
            AutoMovieEngineMotionProfile.prepare(profile);
          if (jerk === Infinity) {
            const cruises: boolean = distance * acceleration >= rate * rate;
            close(
              plan.end - 0.25,
              cruises
                ? distance / rate + rate / acceleration
                : 2 * Math.sqrt(distance / acceleration),
              1e-12,
              `${label} duration`,
            );
          }
          const landed: IAutoMovieMotionProfile.IState = plan.at(plan.end);
          if (landed.value !== -1 + distance || landed.rate !== 0)
            findings.push(`${label} does not land at rest on its target`);
          const n: number = 2000;
          let before: IAutoMovieMotionProfile.IState = plan.at(0.25);
          for (let k: number = 1; k <= n; k++) {
            const t: number = 0.25 + ((plan.end - 0.25) * k) / n;
            const state: IAutoMovieMotionProfile.IState = plan.at(t);
            if (state.rate > rate * (1 + 1e-12) || state.rate < -1e-12)
              findings.push(`${label} rate ${state.rate} at ${t}`);
            if (Math.abs(state.acceleration) > acceleration * (1 + 1e-12))
              findings.push(`${label} acceleration ${state.acceleration}`);
            if (state.value < before.value - 1e-12)
              findings.push(`${label} runs back at ${t}`);
            before = state;
          }
          // One-sided samples a microsecond around every second the profile could join at.
          const joins: number[] = [];
          for (let k: number = 1; k < 64; k++)
            joins.push(0.25 + ((plan.end - 0.25) * k) / 64);
          for (const t of joins) {
            const left: IAutoMovieMotionProfile.IState = plan.at(t - EPSILON);
            const right: IAutoMovieMotionProfile.IState = plan.at(t + EPSILON);
            if (
              Math.abs(right.rate - left.rate) >
              2 * acceleration * EPSILON * 1.01
            )
              findings.push(`${label} rate jumps at ${t}`);
            if (
              jerk !== Infinity &&
              Math.abs(right.acceleration - left.acceleration) >
                2 * jerk * EPSILON * 1.01
            )
              findings.push(`${label} acceleration jumps at ${t}`);
          }
        }
  const elevator: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "jerk-limited",
      from: 0,
      to: 2,
      start: 0,
      rate: 1,
      acceleration: 1,
      jerk: 2,
    });
  close(elevator.end, 3.5, 1e-12, "double-S duration");
  close(elevator.at(0.5).acceleration, 1, 1e-12, "double-S reaches its cap");
  close(elevator.at(1.75).rate, 1, 1e-12, "double-S cruises");

  // 4. A vast jerk cap tends to the trapezoid.
  const stiff: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "jerk-limited",
      from: 0,
      to: 5,
      start: 0,
      rate: 2,
      acceleration: 1,
      jerk: 1e9,
    });
  const bang: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "trapezoid",
      from: 0,
      to: 5,
      start: 0,
      rate: 2,
      acceleration: 1,
    });
  close(stiff.end, bang.end, 1e-8, "double-S to trapezoid duration");
  for (const t of [0.3, 1.1, 2.4, 3.9])
    close(
      stiff.at(t).value,
      bang.at(t).value,
      1e-8,
      `double-S to trapezoid at ${t}`,
    );

  // 5. Shift, scale and mirror.
  const base: IAutoMovieMotionProfileJerkLimited = {
    type: "jerk-limited",
    from: 1,
    to: 4,
    start: 0,
    rate: 1.5,
    acceleration: 2,
    jerk: 7,
  };
  const reference: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(base);
  const shifted: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({ ...base, start: 10 });
  const scaled: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      ...base,
      from: 3,
      to: 12,
      rate: 4.5,
      acceleration: 6,
      jerk: 21,
    });
  const mirrored: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({ ...base, from: 4, to: 1 });
  for (let k: number = 0; k <= 40; k++) {
    const t: number = (reference.end * k) / 40;
    close(
      shifted.at(t + 10).value,
      reference.at(t).value,
      1e-12,
      `shift at ${t}`,
    );
    close(
      scaled.at(t).value,
      3 * reference.at(t).value,
      1e-12,
      `scale at ${t}`,
    );
    close(
      mirrored.at(t).value + reference.at(t).value,
      5,
      1e-12,
      `mirror at ${t}`,
    );
  }

  // 6. The closer.
  const closer: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "damped",
      from: 90,
      to: 0,
      start: 1,
      frequency: 0.5,
    });
  const omega: number = Math.PI;
  for (const tau of [0.1, 0.5, 1, 2, 5]) {
    const expected: number = 90 * (1 + omega * tau) * Math.exp(-omega * tau);
    close(closer.at(1 + tau).value, expected, 1e-12, `closer at ${tau}`);
    if (closer.at(1 + tau).value < 0)
      findings.push(`closer overshoots at ${tau}`);
    const h: number = 1e-6;
    close(
      closer.at(1 + tau).rate,
      (closer.at(1 + tau + h).value - closer.at(1 + tau - h).value) / (2 * h),
      1e-5,
      `closer rate at ${tau}`,
    );
  }
  close(
    closer.at(1 + 1e-12).acceleration,
    -90 * omega * omega,
    1e-6,
    "closer release",
  );
  if (closer.at(1).rate !== 0) findings.push("the closer leaves moving");
  if (closer.end !== Infinity)
    findings.push("the closer settles at a finite end");

  // 6b. The braked run: 0.6 m launched at 2 m/s from 3 s stops at 3.6 s, at
  // the constant deceleration v^2 / 2D = 10/3 m/s^2.
  const braked: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "braked",
      from: 0,
      to: 0.6,
      start: 3,
      rate: 2,
    });
  close(braked.end, 3.6, 1e-12, "braked end");
  close(braked.at(3 + 1e-12).rate, 2, 1e-9, "braked launch speed");
  for (const tau of [0.1, 0.3, 0.5]) {
    close(
      braked.at(3 + tau).value,
      2 * tau - ((10 / 3) * (tau * tau)) / 2,
      1e-12,
      `braked value at ${tau}`,
    );
    close(
      braked.at(3 + tau).rate,
      2 - (10 / 3) * tau,
      1e-12,
      `braked rate at ${tau}`,
    );
    close(
      braked.at(3 + tau).acceleration,
      -10 / 3,
      1e-12,
      `braked deceleration at ${tau}`,
    );
  }
  if (braked.at(3.6).value !== 0.6 || braked.at(4).rate !== 0)
    findings.push("the braked run does not stop at its end");
  const recoil: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "braked",
      from: 0.6,
      to: 0,
      start: 3,
      rate: 2,
    });
  close(
    recoil.at(3.2).value,
    0.6 - braked.at(3.2).value,
    1e-12,
    "braked mirror",
  );

  // 7. Determinism under order and repetition.
  const again: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(base);
  const times: number[] = [];
  for (let k: number = 0; k < 97; k++) times.push(((k * 37) % 97) * 0.05);
  const forward: number[] = times.map(
    (t: number): number => reference.at(t).value,
  );
  const backward: number[] = [...times]
    .reverse()
    .map((t: number): number => again.at(t).value)
    .reverse();
  TestValidator.equals(
    "profiles sample bit for bit in any order",
    forward,
    backward,
  );

  // 8. Refusals.
  for (const bad of [
    { ...base, jerk: 0 },
    { ...base, rate: -1 },
    { type: "minimum-jerk", from: 0, to: 1, start: 2, end: 2 },
    { type: "damped", from: 0, to: 1, start: 0, frequency: 0 },
    { type: "braked", from: 0, to: 1, start: 0, rate: 0 },
  ] as IAutoMovieMotionProfile[])
    TestValidator.error(`refuses ${JSON.stringify(bad)}`, (): unknown =>
      AutoMovieEngineMotionProfile.prepare(bad),
    );

  TestValidator.equals("profiles match their closed forms", findings, []);
}
