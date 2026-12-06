import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { armPlannerAuthored } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/armPlannerAuthored";
import { armPlannerPlayback } from "../../../../../../tooling/test-runner/src/support/motions/armPlanner/armPlannerPlayback";
import { motionHumanBody } from "../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import type { IProblem as IHumanArmTrajectoryProblem } from "./IProblem";
import { solve as humanArmTrajectorySolve } from "./solve";

/**
 * A small performer turns the wrist close to the hat without moving the cue.
 *
 * Scenarios:
 *
 * 1. A held wrist high in its flexion range turns to the prescribed angle.
 * 2. The wrist remains on the same cue and returns to its starting angle.
 */
export function test_motions_posture_arm_planner_tip_hat_small(): void {
  const body = motionHumanBody("f-small");
  const arm = armPlannerAuthored(body, "right");
  const base = arm.base();
  const poised: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [129, 43, 45],
    lower: [112, 0, -82],
    hand: [38, -10, 0],
  };
  const tipped: IAutoMovieMotionHumanArmClearance.IArm = {
    ...poised,
    hand: [46, -10, 0],
  };
  const at = arm.place(base);
  const before = at(arm.encode(poised));
  const cue = armPlannerAuthored.wristSite(arm, base, tipped);
  const site = { ...cue, freedom: { type: "fixed" } } as const;
  const knots = [0, 0.3, 0.6, 0.9, 1.2];
  const problem = (times: readonly number[]): IHumanArmTrajectoryProblem => ({
    body,
    times,
    bases: times.map(() => base),
    arms: [
      {
        side: "right",
        rest: poised,
        guess: tipped,
        sites: times.map((t) => (t >= 0.3 && t <= 0.9 ? site : undefined)),
      },
    ],
    ratio: (t) => Math.min(1, t / 0.3, (1.2 - t) / 0.3),
  });

  const solved = humanArmTrajectorySolve(problem, knots);
  const play = solved.trajectories[0]!;
  for (const t of [0.3, 0.45, 0.6, 0.75, 0.9]) {
    const tipped = at(arm.encode(play(t)));
    TestValidator.predicate(
      `the wrist keeps its cue at ${t} s`,
      AutoMovieEngineVector3.distance(tipped.wrist, cue.point) <=
        cue.disc + 0.001,
    );
    TestValidator.predicate(
      `the wrist turns to the brim at ${t} s`,
      qclose(tipped.hand, cue.rotation!, 1e-4) &&
        !qclose(tipped.hand, before.hand, 1e-4),
    );
  }
  TestValidator.predicate(
    "the wrist returns to its starting attitude",
    qclose(at(arm.encode(play(1.2))).hand, before.hand),
  );
  TestValidator.equals(
    "the hat tip preserves joint ranges and smooth joins",
    armPlannerPlayback(arm.setup, play, solved.state.times),
    [],
  );
}
