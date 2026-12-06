import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A trajectory's jerk cap ramps every change of acceleration over the window its
 * greatest step asks, by averaging the trapezoid profile over that window, so
 * acceleration is continuous and every distance kept.
 *
 * Scenarios, for a 40 m trajectory from rest with acceleration 2, braking 3, cruise
 * 6 m/s and a jerk cap of 6 m/s³, so the window is `τ = 3 / 6` s:
 *
 * 1. Over the first window the acceleration rises linearly, `2 (t − t0) / τ`, with
 *    the state's jerk `2 / τ`, and afterwards holds at 2 with no jerk until the
 *    next step; the uncapped trajectory reports no jerk.
 * 2. Acceleration never jumps: across every millisecond it changes by at most the
 *    cap's `6 × 0.001` m/s², and the jerk read by central differences of the
 *    speed stays within the cap.
 * 3. The entity sets off at the trajectory's start, covers the same 40 m and comes to
 *    rest `τ` after the trapezoid would; the `stop` instant is there and the
 *    plan publishes no constant-acceleration profile.
 * 4. A turn's start instant is the second the averaged motion reaches the turn.
 * 5. A start or end in motion, a non-positive cap and a pause shorter than the
 *    window are refused at their fields.
 * 6. Without a cap the plan is the trapezoid's.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the trajectory, the cap and window and the six behaviours: the first ramp, continuity under the cap, start, distance and arrival, a mapped instant, the refusals and the uncapped default.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real trajectories through `AutoMovieEngineMotionTrajectoryPlanner.plan` and reads only their states, instants and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The ramp `2 (t − t0) / τ`, the window `3 / 6` s, the arrival `τ` late and the jerk bound come from the filter's closed form; a stepped acceleration, a lost distance or an early arrival fails them.
 */
export function test_engine_motion_trajectory_jerk(): void {
  const base: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [
      { kind: "straight", length: 15 },
      { kind: "turn", radius: 20, angle: 40 },
      { kind: "straight", length: 40 - 15 - (20 * 40 * Math.PI) / 180 },
    ],
    cruise: 6,
    acceleration: 2,
    deceleration: 3,
    time: 1,
    transition: 4,
  };
  const trapezoid: IAutoMovieMotionTrajectory.IPlan = plan(base);
  const capped: IAutoMovieMotionTrajectory.IPlan = plan({ ...base, jerk: 6 });
  const tau: number = 3 / 6;
  const t0: number = 1;

  // 1. The first ramp.
  for (const share of [0.25, 0.5, 0.75]) {
    TestValidator.predicate(
      `ramp at ${share}`,
      nclose(capped.at(t0 + share * tau).acceleration, 2 * share, 1e-9),
    );
    TestValidator.predicate(
      `jerk on the ramp at ${share}`,
      nclose(capped.at(t0 + share * tau).jerk, 2 / tau, 1e-9),
    );
  }
  TestValidator.predicate(
    "holds after the ramp",
    nclose(capped.at(t0 + 1.5 * tau).acceleration, 2, 1e-9) &&
      capped.at(t0 + 1.5 * tau).jerk === 0,
  );
  TestValidator.predicate(
    "no jerk without a cap",
    trapezoid.at(t0 + 0.25 * tau).jerk === 0,
  );

  // 2. Continuity and the cap.
  const dt: number = 1e-3;
  let jump: number = 0;
  let jerk: number = 0;
  for (let t: number = t0 - 0.1; t <= capped.end + 0.1; t += dt) {
    jump = Math.max(
      jump,
      Math.abs(capped.at(t + dt).acceleration - capped.at(t).acceleration),
    );
    const h: number = 1e-4;
    jerk = Math.max(
      jerk,
      Math.abs(
        (capped.at(t + h).speed -
          2 * capped.at(t).speed +
          capped.at(t - h).speed) /
          (h * h),
      ),
    );
  }
  TestValidator.predicate(
    "acceleration never jumps",
    jump <= 6 * dt * (1 + 1e-6),
  );
  TestValidator.predicate(
    `jerk within the cap (${jerk})`,
    jerk <= 6 * (1 + 1e-3),
  );

  // 3. Start, distance, end.
  TestValidator.equals("sets off at the start", capped.at(t0).distance, 0);
  TestValidator.predicate(
    "keeps the distance",
    nclose(capped.at(capped.end).distance, trapezoid.length, 1e-9),
  );
  TestValidator.predicate(
    "comes to rest a window later",
    nclose(capped.end, trapezoid.end + tau, 1e-12) &&
      capped.at(capped.end).speed === 0,
  );
  const stop: IAutoMovieMotionTrajectory.IPlanInstant = capped.instants.find(
    (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
      instant.label === "stop",
  )!;
  TestValidator.predicate(
    "the stop instant",
    nclose(stop.time, capped.end, 1e-6),
  );
  TestValidator.equals("no trapezoid profile", capped.profile, null);

  // 4. The turn's start.
  const turn: IAutoMovieMotionTrajectory.IPlanInstant = capped.instants.find(
    (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
      instant.label === "turn2Start",
  )!;
  const turnFrom: number = trapezoid.at(
    trapezoid.instants.find(
      (instant: IAutoMovieMotionTrajectory.IPlanInstant): boolean =>
        instant.label === "turn2Start",
    )!.time,
  ).distance;
  TestValidator.predicate(
    "the turn starts where the averaged motion reaches it",
    nclose(capped.at(turn.time).distance, turnFrom, 1e-6),
  );

  // 5. Refusals.
  for (const [name, trajectory, axis] of [
    [
      "moving start",
      { ...base, jerk: 6, startSpeed: 1 },
      "trajectory.startSpeed",
    ],
    ["moving end", { ...base, jerk: 6, endSpeed: 1 }, "trajectory.endSpeed"],
    ["zero cap", { ...base, jerk: 0 }, "trajectory.jerk"],
    [
      "short pause",
      {
        ...base,
        legs: [
          { kind: "straight", length: 15, pause: 0.2 },
          { kind: "straight", length: 15 },
        ],
        speeds: [0, 0],
        jerk: 6,
      },
      "trajectory.legs[0].pause",
    ],
  ] as const) {
    const result: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.plan(
        trajectory as IAutoMovieMotionTrajectory.ITrajectory,
      );
    TestValidator.predicate(
      `${name} is refused`,
      !result.success && result.axis === axis,
    );
  }

  // 6. Without a cap.
  TestValidator.predicate(
    "the trapezoid has its own profile",
    trapezoid.profile !== null && trapezoid.at(t0 + 0.1).acceleration === 2,
  );
}

/* Plan a trajectory, failing the case on refusal. */
function plan(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
  if (!result.success)
    throw new Error(`the trajectory is refused: ${result.axis}: ${result.reason}`);
  return result.plan;
}
