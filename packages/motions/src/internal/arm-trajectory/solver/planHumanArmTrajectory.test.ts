import { AutoMovieCoreVector3 } from "@automovie/core";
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
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import { planHumanArmTrajectory } from "./planHumanArmTrajectory";
import { prepareAdmittedHumanArmTrajectory } from "./prepareAdmittedHumanArmTrajectory";

test("a corrected grip still permits pace repair in the free approach", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const arm: ReturnType<typeof armPlannerAuthored> = armPlannerAuthored(body, "right");
  const base: ReturnType<typeof arm.base> = arm.base();
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [10, 25, 0], lower: [70, 0, -20], hand: [0, 0, 0],
  };
  const missed: IAutoMovieMotionHumanArmClearance.IArm = { ...rest, lower: [80, 0, -20] };
  const times: number[] = [0, 0.25, 0.5, 0.75, 1];
  const site: ISite = armPlannerAuthored.wristSite(arm, base, rest);
  const problem: IProblem = {
    body, times, bases: times.map(() => base),
    arms: [{ side: "right", rest, sites: [undefined, undefined, undefined, undefined, site] }],
    ratio: (t: number): number => t,
  };
  // With the wrist already at its cue, the entire excursion is unnecessary.
  const laid: IAdmittedHumanArmTrajectory = prepareAdmittedHumanArmTrajectory(
    problem, [[undefined, undefined, undefined, undefined, missed]], 1, () => 0.04,
  );
  const result: ReturnType<typeof planHumanArmTrajectory> = planHumanArmTrajectory(
    () => problem, times, laid, undefined, true, { flip: false },
  );
  assert.ok(result.success, result.success ? undefined : result.errors[0]?.reason);
  const place: ReturnType<typeof arm.place> = arm.place(base);
  const poses: number[][] = times.map((t: number) => arm.encode(result.value.trajectories[0]!(t)));
  assert.ok(AutoMovieCoreVector3.distance(place(poses.at(-1)!).wrist, site.point) <= site.disc);
  assert.ok(laid.read.evaluate([poses]).worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE);
});
