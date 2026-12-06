import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { armPlannerAuthored } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/armPlannerAuthored";
import { armPlannerPlayback } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/armPlannerPlayback";
import { armTrajectoryReading } from "../../../../../../tooling/test-runner/src/support/motions/armTrajectoryReading";
import { motionHumanBody } from "../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import type { IProblem as IHumanArmTrajectoryProblem } from "./IProblem";
import { solve as humanArmTrajectorySolve } from "./solve";

/**
 * A colliding forearm seed gives way to a clear reach beside a partner's head.
 *
 * Scenarios:
 *
 * 1. The starting seed puts the forearm through the head collider.
 * 2. The planned reach clears the head as the hand reaches the dressing cue.
 */
export function test_motions_posture_arm_planner_dress_partner(): void {
  const body = motionHumanBody("m-average");
  const arm = armPlannerAuthored(body, "right");
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [20, 32, 20],
    lower: [75, 0, -30],
    hand: [8, 0, 0],
  };
  const fitting: IAutoMovieMotionHumanArmClearance.IArm = {
    ...rest,
    upper: [13, 32, 20],
  };
  const guess: IAutoMovieMotionHumanArmClearance.IArm = {
    ...rest,
    upper: [48, 32, 20],
  };
  const at = arm.place(arm.base());
  const colliding = at(arm.encode(guess));
  const centre = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(colliding.elbow, colliding.wrist),
    0.5,
  );
  const radius = 0.07;
  const head: IAutoMovieMotionHumanColliders.IPlaced = {
    bone: "head",
    pose: { position: centre, rotation: AutoMovieEngineQuaternion.identity() },
    shapes: [armTrajectoryReading.sphere(radius)],
  };
  const base = { ...arm.base(), others: [head] };
  const site = armPlannerAuthored.wristSite(arm, base, fitting);
  const knots = [0, 0.3, 0.6, 0.9, 1.2];
  const problem = (times: readonly number[]): IHumanArmTrajectoryProblem => ({
    body,
    times,
    bases: times.map(() => base),
    arms: [
      {
        side: "right",
        rest,
        guess,
        sites: times.map((t) => (t >= 0.3 && t <= 0.9 ? site : undefined)),
      },
    ],
    ratio: (t) => Math.min(1, t / 0.3, (1.2 - t) / 0.3),
  });

  TestValidator.predicate(
    "the initial fit puts the forearm inside the partner's head",
    armPlannerAuthored.forearmDistance(colliding, centre) < radius,
  );
  const solved = humanArmTrajectorySolve(problem, knots);
  const play = solved.trajectories[0]!;
  for (let frame = 0; frame <= 36; ++frame) {
    const t = frame / 30;
    const shown = at(arm.encode(play(t)));
    TestValidator.predicate(
      `the forearm clears the head at frame ${frame}`,
      armPlannerAuthored.forearmDistance(shown, centre) >= radius,
    );
    if (frame >= 9 && frame <= 27)
      TestValidator.predicate(
        `the hand reaches the dressing cue at frame ${frame}`,
        AutoMovieEngineVector3.distance(shown.wrist, site.point) <=
          site.disc + 0.001,
      );
  }
  TestValidator.equals(
    "the dressing reach preserves joint ranges and smooth joins",
    armPlannerPlayback(arm.setup, play, solved.state.times),
    [],
  );
}
