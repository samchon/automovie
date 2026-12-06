import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A timed trajectory's state carries the curvature's second rate along the path and
 * the jerk along it, read from its cubic path in closed form.
 *
 * Scenarios, for a timed trajectory bending left through four samples:
 *
 * 1. Inside each interval, `curvatureSecond` equals the change of `curvatureRate`
 *    per metre of distance across a few microseconds.
 * 2. There, `jerk` equals the change of `acceleration` per second across the same
 *    microseconds.
 * 3. Before the trajectory begins and after it ends, the jerk is 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the timed trajectory, the two derivatives and the rest outside it.
 * @evidence contracts/development/testing.md#behavioral-verification Plans a real timed trajectory through `AutoMovieEngineMotionTrajectoryPlanner.timed` and reads only its states.
 * @evidence contracts/development/testing.md#independent-expectations Each closed form is held to the central difference of the quantity it differentiates, read from the same plan's published states; a wrong sign, a missing term or a per-second rate read as per-metre fails them.
 */
export function test_engine_motion_trajectory_timed_derivatives(): void {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.timed([
      { time: 0, x: 0, z: 0 },
      { time: 2, x: 0.5, z: 4 },
      { time: 4, x: 2.5, z: 7.5 },
      { time: 6, x: 6, z: 9.5 },
    ]);
  if (!result.success) throw new Error(result.reason);
  const plan: IAutoMovieMotionTrajectory.IPlan = result.plan;
  // A central difference over ±h errs by h² / 6 times the third derivative,
  // 1e-10 / 6 · M for M of order one on this smooth cubic, and rounding adds
  // about 2 ε |f| / (2h), 1e-11 for f of order one; the bound of 1e-7
  // relative clears both by three decades, while a missing term or a wrong
  // sign misses it by order one. (The cubic's jerk vector is constant per
  // interval, but the jerk along the path is the speed's second rate, which
  // is not, so the difference is the oracle.)
  const h: number = 1e-5;
  for (const seconds of [0.7, 1.3, 2.6, 3.4, 4.5, 5.2]) {
    const before: IAutoMovieMotionTrajectory.IState = plan.at(seconds - h);
    const now: IAutoMovieMotionTrajectory.IState = plan.at(seconds);
    const after: IAutoMovieMotionTrajectory.IState = plan.at(seconds + h);
    const second: number =
      (after.curvatureRate - before.curvatureRate) /
      (after.distance - before.distance);
    TestValidator.predicate(
      `curvature second rate at ${seconds}`,
      nclose(now.curvatureSecond, second, 1e-7 * Math.max(1, Math.abs(second))),
    );
    const jerk: number = (after.acceleration - before.acceleration) / (2 * h);
    TestValidator.predicate(
      `jerk at ${seconds}`,
      nclose(now.jerk, jerk, 1e-7 * Math.max(1, Math.abs(jerk))),
    );
  }
  TestValidator.equals("no jerk before the trajectory", plan.at(-1).jerk, 0);
  TestValidator.equals("no jerk after the trajectory", plan.at(7).jerk, 0);
}
