import {
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeTrajectory,
} from "../index";
import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * `admitSteering` refuses a trajectory whose curvature jumps or turns faster in
 * time than a steering bound, naming the field to change (#4329, G12).
 *
 * Scenarios, on a 10 m straight into a 90 degree turn of radius 8 m and out,
 * cruising at 4 m/s:
 *
 * 1. Without a transition the first join steps the curvature, and the refusal
 *    names `trajectory.legs[1]`.
 * 2. With a 4 m transition each easement turns the curvature at `(1/8) / 4 * 4` =
 *    1/8 1/(m s), so a bound of 0.2 admits the trajectory.
 * 3. A bound of 1/16 refuses `trajectory.transition` with at least 8 m: the curvature
 *    change is fixed, so the stretch must double to halve its rate.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Plans real trajectories with the engine and admits them through the archetype helper; a step admitted, a slow easement refused, a fast one admitted or a wrong field or least length is caught.
 * @evidence contracts/development/testing.md#independent-expectations The easement rate is the curvature change over the half-transition times the cruising speed, and the least length scales with the rate over the bound, both by hand.
 * @evidence contracts/development/common.md#meaningful-documentation Names the trajectory, the bounds and the fields each refusal names.
 */
export function test_archetypes_core_trajectory_steering(): void {
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 10 },
      { kind: "turn", radius: 8, angle: 90 },
      { kind: "straight", length: 10 },
    ],
    cruise: 4,
    startSpeed: 4,
    endSpeed: 4,
  };
  function planned(transition?: number): IAutoMovieMotionTrajectory.IPlan {
    const result: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.plan(
        transition === undefined ? trajectory : { ...trajectory, transition },
      );
    if (!result.success) throw new Error(result.reason);
    return result.plan;
  }
  function refusal(read: () => void): AutoMovieArchetypeRefusal | null {
    try {
      read();
    } catch (error) {
      if (error instanceof AutoMovieArchetypeRefusal) return error;
      throw error;
    }
    return null;
  }
  const stepped: AutoMovieArchetypeRefusal | null = refusal((): void =>
    AutoMovieArchetypeTrajectory.admitSteering(
      "car",
      planned(),
      1,
      "is too fast",
    ),
  );
  TestValidator.equals(
    "a step is refused at its leg",
    stepped?.axis,
    "trajectory.legs[1]",
  );
  TestValidator.equals(
    "a slow easement is admitted",
    refusal((): void =>
      AutoMovieArchetypeTrajectory.admitSteering(
        "car",
        planned(4),
        0.2,
        "is too fast",
      ),
    ),
    null,
  );
  const fast: AutoMovieArchetypeRefusal | null = refusal((): void =>
    AutoMovieArchetypeTrajectory.admitSteering(
      "car",
      planned(4),
      1 / 16,
      "is too fast",
    ),
  );
  TestValidator.equals(
    "a fast easement names the transition",
    fast?.axis,
    "trajectory.transition",
  );
  TestValidator.predicate(
    "the least transition doubles the given one",
    fast !== null &&
      fast.feasible !== null &&
      fast.feasible.kind === "range" &&
      fast.feasible.minimum !== null &&
      nclose(fast.feasible.minimum, 8, 1e-12),
  );
}
