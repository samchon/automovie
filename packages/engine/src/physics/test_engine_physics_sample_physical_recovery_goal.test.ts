import {
  AutoMovieEnginePhysicalBalance,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type { IAutoMovieSamplePhysicalRecoveryGoal } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";

/**
 * The recovery swing's path supplies the acceleration its tracking feeds
 * forward (Khadiv et al. 2017, Section III-C), consistent with its own
 * velocity, and a minimum-jerk transfer peaks at 10 sqrt(3) / 3 d / T^2 (Flash
 * and Hogan 1985):
 *
 * 1. At several clocks inside the swing the acceleration matches the central
 *    difference of the sampled velocity, horizontally and vertically.
 * 2. The horizontal acceleration's peak, at progress 1/2 - sqrt(3)/6, is
 *    `AutoMovieEnginePhysicalBalance.MINIMUM_JERK` d / T^2.
 * 3. The clearance h 16 (p (1 - p))^2 starts and ends at rest, decelerates at -16
 *    h / T^2 at mid-swing, and its acceleration peaks at
 *    `AutoMovieEnginePhysicalBalance.CLEARANCE` h / T^2 at lift-off.
 * 4. Before and after the swing the acceleration is zero.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies swing-path acceleration, its relation to sampled velocity and the zero acceleration outside the span.
 * @evidence contracts/development/testing.md#behavioral-verification Samples horizontal and vertical feed-forward at interior phases, lift-off, midpoint and before and after the swing.
 * @evidence contracts/development/testing.md#independent-expectations Central velocity differences check both axes. Minimum jerk peaks at 10√3 d/(3T²), and the clearance quartic gives midpoint acceleration −16h/T².
 */
export function test_engine_physics_sample_physical_recovery_goal(): void {
  const failures: string[] = [];
  const T: number = 0.3;
  const [dx, dz] = [0.3, 0.1];
  function sample(
    seconds: number,
  ): IAutoMovieSamplePhysicalRecoveryGoal.IResult {
    return AutoMovieEnginePhysics.prepareSamplePhysicalRecoveryGoal({
      swing: {
        bone: "foot",
        kind: "swing",
        start: 0,
        end: T,
        from: { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 },
        to: { point: [dx, dz], yaw: 0, pitch: 0, clearance: 0 },
      },
      height: 0.05,
    })({
      point: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      time: seconds,
    });
  }
  const h: number = 1e-6;
  for (const progress of [0.15, 0.4, 0.5, 0.7, 0.9]) {
    const t: number = progress * T;
    const a = sample(t).acceleration;
    const before = sample(t - h).velocity;
    const after = sample(t + h).velocity;
    for (const axis of ["x", "y", "z"] as const) {
      const expected: number = (after[axis] - before[axis]) / (2 * h);
      if (
        !(
          Math.abs(a[axis] - expected) <=
          DIFFERENCE * Math.max(1, Math.abs(expected))
        )
      )
        failures.push(
          `progress ${progress} ${axis}: ${a[axis]} against ${expected}`,
        );
    }
  }
  const peak: number = (0.5 - Math.sqrt(3) / 6) * T;
  const expected: number =
    (AutoMovieEnginePhysicalBalance.MINIMUM_JERK * Math.hypot(dx, dz)) /
    (T * T);
  const a = sample(peak).acceleration;
  const actual: number = Math.hypot(a.x, a.z);
  if (
    !(Math.abs(actual - expected) <= PhysicalTolerance.ACCUMULATED * expected)
  )
    failures.push(`peak ${actual} against ${expected}`);
  // The clearance leaves and meets the floor at rest, and its acceleration
  // peaks at lift-off and touchdown.
  for (const seconds of [1e-6, T - 1e-6]) {
    const vy: number = sample(seconds).velocity.y;
    if (!(Math.abs(vy) < DIFFERENCE))
      failures.push(`vertical speed ${vy} at ${seconds}, not at rest`);
  }
  const middle: number = sample(T / 2).acceleration.y;
  if (
    !(Math.abs(middle + (16 * 0.05) / (T * T)) < PhysicalTolerance.ACCUMULATED)
  )
    failures.push(`mid-swing vertical acceleration ${middle}, not -16 h / T^2`);
  const start: number = sample(1e-9).acceleration.y;
  const peakUp: number =
    (AutoMovieEnginePhysicalBalance.CLEARANCE * 0.05) / (T * T);
  if (!(Math.abs(start - peakUp) <= PhysicalTolerance.CONVERGED * peakUp))
    failures.push(
      `lift-off vertical acceleration ${start}, not CLEARANCE h / T^2`,
    );
  for (const seconds of [-0.1, T + 0.1]) {
    const outside = sample(seconds).acceleration;
    if (outside.x !== 0 || outside.y !== 0 || outside.z !== 0)
      failures.push(
        `acceleration ${JSON.stringify(outside)} outside the swing at ${seconds}`,
      );
  }
  TestValidator.equals("recovery swing feed-forward", failures, []);
}

/**
 * How far a sampled rate may stand from its centred difference, relative: the
 * difference's own second-order error over its step, with a microsecond read at
 * either end, both under 1e-4.
 */
const DIFFERENCE: number = 1e-4;
