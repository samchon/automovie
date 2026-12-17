import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { armPlannerAuthored } from "../../test/motions/armPlanner/armPlannerAuthored";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IProblem } from "../human-arm-trajectory/IProblem";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import { prepareAdmittedHumanArmTrajectory } from "./prepareAdmittedHumanArmTrajectory";
import { prepareHumanArmPrescribed } from "./prepareHumanArmPrescribed";
import { prepareTrackHumanArmHolds } from "./prepareTrackHumanArmHolds";

test("repairing a missed wrist cue preserves the next admitted elbow bend", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const arm: ReturnType<typeof armPlannerAuthored> = armPlannerAuthored(body, "right");
  const base: ReturnType<typeof arm.base> = arm.base();
  function bent(angle: number): IAutoMovieMotionHumanArmClearance.IArm {
    return { upper: [10, 25, 0], lower: [angle, 0, -20], hand: [0, 0, 0] };
  }
  const times: number[] = [0, 1, 2, 3];
  const site: ISite = armPlannerAuthored.wristSite(arm, base, bent(70));
  // The second wrist stays inside the 1 cm disc as the elbow starts to bend.
  const problem: IProblem = {
    body,
    times,
    bases: times.map(() => base),
    arms: [{
      side: "right",
      rest: bent(70),
      sites: [undefined, site, site, armPlannerAuthored.wristSite(arm, base, bent(74))],
    }],
    ratio: (): number => 1,
  };
  const laid: IAdmittedHumanArmTrajectory = prepareAdmittedHumanArmTrajectory(
    problem, [[undefined, bent(80), bent(72), bent(74)]], 1, () => 1,
  );
  const { context, evaluation, evaluate } = laid.read;
  assert.ok(evaluation);
  assert.deepEqual(evaluation.placementFailing, [false, true, false, false]);
  const tracked: IAdmittedHumanArmTrajectory = prepareTrackHumanArmHolds(
    context, prepareHumanArmPrescribed(context), prepareBoundedHumanArmKnotRates(context),
  )(laid, evaluation);
  assert.ok(evaluate(tracked.read.x).worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE);
  assert.ok(nclose(tracked.trajectories[0]!(2).lower[0], 72, 1e-10));
});
