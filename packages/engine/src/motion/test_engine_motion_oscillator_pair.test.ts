import { AutoMovieEngineMotionOscillator } from "@automovie/engine";
import type { IAutoMovieMotionOscillator } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A damped spring moves both masses and conserves their total momentum.
 *
 * Scenarios:
 * 1. Unequal masses under critical damping preserve their centre's drift and
 *    follow the analytic separation and velocity, even in reverse seek order.
 * 2. An undamped spring from rest separation reaches the declared excursion
 *    bound at a quarter-cycle, then returns to rest separation.
 * 3. A nonpositive mass is refused in preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two-mass balance, the energy limit and the preparation refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Samples both ends of the public prepared response at unordered times and checks their positions, velocities and total momentum.
 * @evidence contracts/development/testing.md#independent-expectations The expectations use the critical and undamped solutions with a unit angular frequency and the authored 1:3 mass ratio.
 */
export function test_engine_motion_oscillator_pair(): void {
  const tolerance: number = 1e-12;
  const props: IAutoMovieMotionOscillator.IPair = {
    frequency: 1 / (2 * Math.PI),
    damping: 1,
    restOffset: { x: 2, y: 0, z: 0 },
    first: {
      mass: 1,
      value: { x: 1, y: 2, z: -3 },
      rate: { x: 1, y: -1, z: 0.5 },
    },
    second: {
      mass: 3,
      value: { x: 4, y: 2, z: -3 },
      rate: { x: 3, y: -1, z: 0.5 },
    },
  };
  const pair: IAutoMovieMotionOscillator.IPairResponse =
    AutoMovieEngineMotionOscillator.preparePair(props);
  TestValidator.predicate(
    "the initial displacement and speed give the energy bound",
    nclose(pair.extensionBound, Math.sqrt(5), tolerance),
  );
  for (const t of [1.2, 0, 2 / 3, 0.2, 1.2]) {
    const { first, second }: IAutoMovieMotionOscillator.IPairSample = pair.at(
      t,
    );
    const error: number = (1 + 3 * t) * Math.exp(-t);
    const relativeRate: number = (2 - 3 * t) * Math.exp(-t);
    const centreX: number = 3.25 + 2.5 * t;
    const separation: number = 2 + error;
    TestValidator.predicate(
      `both masses take their reciprocal displacement and velocity at ${t} s`,
      vclose(first.value, { x: centreX - 0.75 * separation, y: 2 - t, z: -3 + t / 2 }, tolerance) &&
        vclose(second.value, { x: centreX + 0.25 * separation, y: 2 - t, z: -3 + t / 2 }, tolerance) &&
        vclose(first.rate, { x: 2.5 - 0.75 * relativeRate, y: -1, z: 0.5 }, tolerance) &&
        vclose(second.rate, { x: 2.5 + 0.25 * relativeRate, y: -1, z: 0.5 }, tolerance),
    );
    TestValidator.predicate(
      `the spring leaves total momentum unchanged at ${t} s`,
      nclose(first.rate.x + 3 * second.rate.x, 10, tolerance) &&
        nclose(first.value.x + 3 * second.value.x, 13 + 10 * t, tolerance) &&
        Math.abs(second.value.x - first.value.x - 2) <= pair.extensionBound,
    );
  }

  const undamped: IAutoMovieMotionOscillator.IPairResponse =
    AutoMovieEngineMotionOscillator.preparePair({
      ...props,
      damping: 0,
      second: { ...props.second, value: { ...props.second.value, x: 3 } },
    });
  const peak: IAutoMovieMotionOscillator.IPairSample = undamped.at(Math.PI / 2);
  const returned: IAutoMovieMotionOscillator.IPairSample = undamped.at(Math.PI);
  TestValidator.predicate(
    "the undamped extension reaches the bound and returns",
    nclose(undamped.extensionBound, 2, tolerance) &&
      nclose(peak.second.value.x - peak.first.value.x, 4, tolerance) &&
      nclose(peak.second.rate.x, peak.first.rate.x, tolerance) &&
      nclose(returned.second.value.x - returned.first.value.x, 2, tolerance),
  );
  TestValidator.predicate(
    "a spring end must have positive mass",
    throwsError(
      () =>
        AutoMovieEngineMotionOscillator.preparePair({
          ...props,
          second: { ...props.second, mass: 0 },
        }),
      "both spring masses must be positive",
    ),
  );
}
