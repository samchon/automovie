import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePosedHumanArmClearance } from "../arm-clearance/preparePosedHumanArmClearance";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { humanArmPlannedPlanned } from "./humanArmPlannedPlanned";

for (const side of ["left", "right"] as const)
  test(`fits one ${side} reach per candidate and keeps the first reachable wrist`, async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const standing: IAutoMovieMotionHumanPosture =
      prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(standing).pose;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
    const wrist: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition;
    const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition;
    const target: IAutoMovieHumanLimbGoal = {
      point: { x: wrist.x, y: wrist.y + 0.15, z: wrist.z + 0.2 },
      bend: { x: elbow.x + (side === "left" ? 0.1 : -0.1), y: elbow.y, z: elbow.z - 0.1 },
    };
    // Both sides solve in the right arm's frame. Each projection reads
    // the resting pose once with the opposite arm already placed.
    let projections: number = 0;
    const [alone, beside]: IAutoMovieMotionHumanBody["reads"]["rightArm"] = body.reads.rightArm;
    const measured: IAutoMovieMotionHumanBody = {
      ...body,
      reads: {
        ...body.reads,
        rightArm: [alone, {
          ...beside,
          demand: {
            ...beside.demand,
            map(source: IAutoMoviePose): IAutoMovieResolvedBones {
              ++projections;
              return beside.demand.map(source);
            },
          },
        }],
      },
    };
    const family: IAutoMovieHumanLimbGoal.IReadFamily = {
      key: side,
      owner: {},
      axes: [{ values: [0, 1], unit: "turn" }],
      at: ([choice]: readonly number[]): IAutoMovieHumanLimbGoal =>
        choice === 0
          ? { ...target, reach: "exact", point: { ...target.point, z: 2 } }
          : { ...target },
    };
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = { start: 0, ready: 1, relax: 1, end: 1 };
    const carry: IAutoMovieMotionHumanArmPlanned.IPlanned = {
      side,
      rest: prepareHumanArmAnglesAngles(side)(pose),
      goal: (): IAutoMovieHumanLimbGoal => ({ ...target, family }),
      weight: (t: number): number => t,
    };
    const play: IAutoMovieMotionHumanArmTrajectory.Played = requireMotionValue(
      humanArmPlannedPlanned(measured, span, [carry], (): IAutoMovieMotionHumanPosture => standing),
    )[0]!;
    assert.equal(play.choice?.values[0], 1);
    const place: ReturnType<typeof preparePosedHumanArmClearance> = preparePosedHumanArmClearance(side);
    for (const t of [1, 0, 1]) {
      const arm: IAutoMoviePose = place(pose, play(t));
      const hand: IAutoMovieVector3 = body.poseResolution.resolveMap(arm)[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition;
      const errorMm: number = 1000 * AutoMovieEngineVector3.distance(hand, t === 0 ? wrist : target.point);
      assert.ok(errorMm <= HUMAN_ARM_TRAJECTORY_TOLERANCE);
    }
    assert.equal(projections, 2);
  });
