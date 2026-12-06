import {
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieEngineMotionTrajectoryPlanner` eases a trajectory's curvature joins on a Bloss
 * transition when asked: curvature on `3t² − 2t³` of the easement's share, so
 * its rate is continuous and 0 at both ends, with the clothoid kept as the
 * default.
 *
 * Scenarios, for a 20 m straight, a 90 degree left turn of radius `R` = 15 m
 * and a 20 m straight, cruised at 5 m/s with an 8 m transition:
 *
 * 1. Leaving `easement` out plans the same states, bit for bit, as `easement:
 *    "clothoid"`.
 * 2. Through the Bloss easement into the turn, the curvature at the share `t` is
 *    `(3t² − 2t³) / R`, its rate along the path `6t(1 − t) / (R T)` and that
 *    rate's own rate `6(1 − 2t) / (R T²)`; the heading turned is `T (t³ − t⁴ /
 *    2) / R` radians, `T` the transition.
 * 3. The curvature rate is continuous: 0 at each easement's outer ends, where the
 *    straight and the turn have none, and equal on both sides of the join in
 *    the easement's middle; the published easement rate is its greatest, `1.5 /
 *    (R T)`.
 * 4. The trajectory turns the same total heading as with clothoids, and ends at the
 *    same heading, so every leg keeps its length and heading change.
 * 5. An explicit Bloss clothoid leg runs from the curvature before it to its own
 *    on the same cubic, its rate 0 at both ends.
 * 6. Two plans of one trajectory read the same states, bit for bit, in any order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the trajectory, the Bloss shape and the six behaviours it pins: default, closed forms, rate continuity, total turn, an explicit leg and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real trajectories through `AutoMovieEngineMotionTrajectoryPlanner.plan` and reads their states; no internal row or shape is touched.
 * @evidence contracts/development/testing.md#independent-expectations Curvature, rate and heading come from Bloss's cubic and its integral computed here, the rate's greatest value from `6t(1 − t)` at the middle, and the total turn from the clothoid trajectory; a linear easement or a reset heading fails them.
 */
export function test_engine_motion_trajectory_bloss(): void {
  const R: number = 15;
  const T: number = 8;
  const base: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 20 },
      { kind: "turn", radius: R, angle: 90 },
      { kind: "straight", length: 20 },
    ],
    cruise: 5,
    acceleration: 2,
    deceleration: 2,
    transition: T,
  };
  const clothoid: IAutoMovieMotionTrajectory.IPlan = plan(base);
  const named: IAutoMovieMotionTrajectory.IPlan = plan({
    ...base,
    easement: "clothoid",
  });
  const bloss: IAutoMovieMotionTrajectory.IPlan = plan({
    ...base,
    easement: "bloss",
  });

  // 1. The default.
  for (const seconds of sample(clothoid))
    TestValidator.equals(
      `clothoid default at ${seconds}`,
      JSON.stringify(named.at(seconds)),
      JSON.stringify(clothoid.at(seconds)),
    );

  // 2. Inside the easement into the turn: it begins T / 2 before the join at
  // 20 m and the path is level, so ground equals path distance.
  const entry: number = 20 - T / 2;
  const entering: number = heading(bloss.at(bloss.when(entry)));
  for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const state: IAutoMovieMotionTrajectory.IState = bloss.at(
      bloss.when(entry + t * T),
    );
    TestValidator.predicate(
      `curvature at ${t}`,
      nclose(state.curvature, (t * t * (3 - 2 * t)) / R, 1e-9),
    );
    TestValidator.predicate(
      `curvature rate at ${t}`,
      nclose(state.curvatureRate, (6 * t * (1 - t)) / (R * T), 1e-9),
    );
    TestValidator.predicate(
      `curvature second rate at ${t}`,
      nclose(state.curvatureSecond, (6 * (1 - 2 * t)) / (R * T * T), 1e-9),
    );
    TestValidator.predicate(
      `heading turned at ${t}`,
      nclose(
        heading(state) - entering,
        ((T * t * t * t * (1 - t / 2)) / R) * (180 / Math.PI),
        1e-7,
      ),
    );
  }

  // 3. Continuity of the rate.
  const h: number = 1e-6;
  for (const [name, distance, expected] of [
    ["entry", entry, 0],
    ["middle", 20, 1.5 / (R * T)],
    ["exit", 20 + (R * Math.PI) / 2 - T / 2, 0],
  ] as const) {
    const before: number = bloss.at(bloss.when(distance - h)).curvatureRate;
    const after: number = bloss.at(bloss.when(distance + h)).curvatureRate;
    TestValidator.predicate(
      `rate continuous at the ${name}`,
      nclose(before, after, 1e-5) && nclose(after, expected, 1e-5),
    );
  }
  TestValidator.predicate(
    "the published easement rate is its greatest",
    bloss.easements.every(
      (easement: IAutoMovieMotionTrajectory.IEasement): boolean =>
        nclose(Math.abs(easement.curvatureRate), 1.5 / (R * T), 1e-9),
    ),
  );

  // 4. The total turn.
  TestValidator.predicate(
    "the same total heading as with clothoids",
    nclose(
      heading(bloss.at(bloss.end)),
      heading(clothoid.at(clothoid.end)),
      1e-9,
    ) && nclose(bloss.length, clothoid.length, 1e-9),
  );

  // 5. An explicit Bloss leg.
  const leg: IAutoMovieMotionTrajectory.IPlan = plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 5 },
      { kind: "clothoid", length: 10, curvature: 0.1, easement: "bloss" },
      { kind: "turn", radius: 10, angle: 30 },
    ],
    cruise: 3,
    acceleration: 1,
    deceleration: 1,
  });
  for (const [t, expected, rate] of [
    [0, 0, 0],
    [0.5, 0.05, 0.015],
    [1, 0.1, 0],
  ] as const) {
    const distance: number =
      5 + 10 * t + (t === 0 ? 1e-9 : t === 1 ? -1e-9 : 0);
    const state: IAutoMovieMotionTrajectory.IState = leg.at(leg.when(distance));
    TestValidator.predicate(
      `explicit Bloss leg at ${t}`,
      nclose(state.curvature, expected, 1e-8) &&
        nclose(state.curvatureRate, rate, 1e-8),
    );
  }

  // 6. Determinism.
  const again: IAutoMovieMotionTrajectory.IPlan = plan({
    ...base,
    easement: "bloss",
  });
  const seconds: number[] = sample(bloss);
  const first: string[] = seconds.map((s: number): string =>
    JSON.stringify(bloss.at(s)),
  );
  for (const i of [...seconds.keys()].reverse())
    TestValidator.equals(
      `bitwise at ${seconds[i]}`,
      JSON.stringify(again.at(seconds[i]!)),
      first[i],
    );
}

/* Plan a trajectory, failing the case on a refusal. */
function plan(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
  if (!result.success)
    throw new Error(`the trajectory is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}

/* Forty intervals over the plan's window. */
function sample(trajectory: IAutoMovieMotionTrajectory.IPlan): number[] {
  const from: number = trajectory.knots[0]!;
  return Array.from(
    { length: 41 },
    (_: unknown, i: number): number =>
      from + ((trajectory.end - from) * i) / 40,
  );
}

/* A state's heading, degrees, positive toward `+X`. */
function heading(state: IAutoMovieMotionTrajectory.IState): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    state.placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}
