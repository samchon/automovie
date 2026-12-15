import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareAdmitHumanLimbReach } from "./prepareAdmitHumanLimbReach";

test("only exact requests bind the limb and each distinct attachment once", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const pose: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
  const bound: AutoMovieHumanoidBone[][] = [];
  let maps: number = 0;
  const counted: IAutoMovieMotionHumanBody = {
    ...body,
    poseResolution: {
      ...body.poseResolution,
      prepareBones(requested: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand {
        bound.push([...requested]);
        const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand = body.poseResolution.prepareBones(requested);
        return {
          ...demand,
          map(current: IAutoMoviePose): IAutoMovieResolvedBones {
            ++maps;
            return demand.map(current);
          },
        };
      },
    },
  };
  const admit: ReturnType<typeof prepareAdmitHumanLimbReach> = prepareAdmitHumanLimbReach(counted, "rightLeg");
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 }, on: "hips",
  };
  assert.equal(requireMotionValue(admit(pose, goal)), goal);
  assert.equal(bound.length, 0);
  assert.equal(maps, 0);
  goal.reach = "exact";
  for (let i: number = 0; i < 64; ++i) {
    goal.on = i % 2 === 0 ? "hips" : "leftUpperLeg";
    goal.point.z = i % 4 < 2 ? 0 : 3;
    assert.equal(admit(pose, goal).success, i % 4 < 2);
  }
  delete goal.on;
  assert.equal(admit(pose, goal).success, false);
  assert.equal(admit(pose, goal).success, false);
  assert.deepEqual(bound, [
    ["rightUpperLeg", "rightLowerLeg", "rightFoot", "hips"],
    ["rightUpperLeg", "rightLowerLeg", "rightFoot", "leftUpperLeg"],
    ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
  ]);
  assert.equal(maps, 66);
});

test("only a free roll can bring the far wrist around a reachable shaft", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const pose: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const shoulder: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition;
  const elbow: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftLowerArm]!.worldPosition;
  const wrist: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftHand]!.worldPosition;
  const length: number = AutoMovieCoreVector3.distance(shoulder, elbow) +
    AutoMovieCoreVector3.distance(elbow, wrist);
  const admit: ReturnType<typeof prepareAdmitHumanLimbReach> =
    prepareAdmitHumanLimbReach(body, "leftArm");
  // The wrist is 50 mm beyond full extension. A half turn about the
  // vertical shaft saves 80 mm without changing the height of contact.
  const contact: IAutoMovieVector3 = { x: 0, y: 0.012, z: -0.04 };
  const goal: IAutoMovieHumanLimbGoal = {
    point: { ...shoulder, z: shoulder.z + length + 0.05 },
    rotation: AutoMovieCoreQuaternion.identity(),
    bend: elbow,
    reach: "exact",
    freedom: { type: "cylinder", axis: { x: 0, y: 1, z: 0 } },
    contact,
  };
  const turned: IAutoMovieHumanLimbGoal = requireMotionValue(admit(pose, goal));
  const site: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    turned.point,
    AutoMovieCoreQuaternion.rotateVector(turned.rotation!, contact),
  );
  assert.ok(nclose(AutoMovieCoreVector3.distance(turned.point, shoulder), length - 0.03, 1e-12));
  assert.ok(nclose(AutoMovieCoreVector3.distance(site, AutoMovieCoreVector3.add(goal.point, contact)), 0, 1e-12));
  assert.equal(admit(pose, { ...goal, freedom: { type: "fixed" } }).success, false);
  assert.equal(admit(pose, {
    ...goal,
    point: { ...goal.point, z: goal.point.z + 0.04 },
  }).success, false);
});
