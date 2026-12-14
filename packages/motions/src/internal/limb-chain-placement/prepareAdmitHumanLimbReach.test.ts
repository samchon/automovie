import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareAdmitHumanLimbReach } from "./prepareAdmitHumanLimbReach";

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
