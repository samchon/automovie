import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanHandFrameOfPose } from "./prepareHumanHandFrameOfPose";

test("binds a hand surface's bone demand once and reads each later pose without preparing", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let demands: number = 0;
  let full: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    poseResolution: {
      ...original.poseResolution,
      prepareBones(requested: readonly AutoMovieHumanoidBone[]) {
        ++demands;
        return original.poseResolution.prepareBones(requested);
      },
      resolveMap(pose: IAutoMoviePose) {
        ++full;
        return original.poseResolution.resolveMap(pose);
      },
    },
  };
  const entry: IAutoMoviePose = motionActionContext(original, {}).entry.pose;
  // The elbow bent 40 degrees further moves the wrist.
  const bent: IAutoMoviePose = {
    ...entry,
    joints: [
      ...entry.joints.filter((joint: IAutoMovieJointPose): boolean => joint.bone !== "rightLowerArm"),
      {
        bone: "rightLowerArm",
        flexion: (entry.joints.find((joint) => joint.bone === "rightLowerArm")?.flexion ?? 0) + 40,
        abduction: 0,
        twist: 0,
      },
    ],
  };
  const wrist = prepareHumanHandFrameOfPose(body, "right", "wrist");
  const tip = prepareHumanHandFrameOfPose(body, "right", "indexTip");
  // A digit's offset may be measured on its first read; every later read
  // reuses the bound demand and that offset.
  wrist(entry);
  tip(entry);
  const bound: number = demands;
  const measured: number = full;
  assert.ok(bound > 0);
  const hand: number = AutoMovieCoreBoneIndex.rightHand;
  for (const pose of [entry, bent, entry, bent, bent, entry]) {
    // The wrist surface is the wrist joint itself.
    assert.ok(vclose(
      wrist(pose).point,
      original.poseResolution.resolveMap(pose)[hand]!.worldPosition,
      1e-12,
    ));
    tip(pose);
  }
  assert.ok(!vclose(wrist(entry).point, wrist(bent).point, 1e-3));
  assert.ok(!vclose(tip(entry).point, tip(bent).point, 1e-3));
  assert.equal(demands, bound);
  assert.equal(full, measured);
});
