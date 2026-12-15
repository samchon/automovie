import { qclose, vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareWristAt } from "./prepareWristAt";

test("resolves the entry wrist on its first read alone when nothing beneath holds the arm", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let rig: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    poseResolution: {
      ...original.poseResolution,
      prepareBones(requested: readonly AutoMovieHumanoidBone[]) {
        ++rig;
        return original.poseResolution.prepareBones(requested);
      },
      resolveMap(pose: IAutoMoviePose) {
        ++rig;
        return original.poseResolution.resolveMap(pose);
      },
    },
  };
  const context = { ...motionActionContext(original, {}), body };
  const wristAt = prepareWristAt(context, "right");
  assert.equal(rig, 0);
  const first = requireMotionValue(wristAt(0.5));
  const measured: number = rig;
  assert.ok(measured > 0);
  // The entry pose's own hand bone, read independently.
  const hand = original.poseResolution.resolveMap(context.entry.pose)[AutoMovieCoreBoneIndex.rightHand]!;
  assert.ok(vclose(first.point, hand.worldPosition, 1e-6));
  assert.ok(qclose(first.rotation, hand.worldRotation, 1e-6));
  for (const t of [0, 1, 0.25, 1, 0, 0.75]) {
    const at = requireMotionValue(wristAt(t));
    assert.ok(vclose(at.point, first.point, 1e-12) && qclose(at.rotation, first.rotation, 1e-12));
  }
  assert.equal(rig, measured);
});
