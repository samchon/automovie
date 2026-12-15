import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import { PREPARE_SUPPORT_HELD_FRAMES_LIMBS } from "../locomotion/PREPARE_SUPPORT_HELD_FRAMES_LIMBS";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareCachedHeldFrames } from "../support-contacts/prepareCachedHeldFrames";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { prepareSupportHeldFrames } from "./prepareSupportHeldFrames";

test("shares held demands across reverse keys and binds a raised toe separately", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const stand: ReturnType<typeof prepareStandPosture> = prepareStandPosture(body);
  const a: IAutoMovieMotionHumanPosture = stand({ x: 0, y: 0, z: 0 }, 0);
  const b: IAutoMovieMotionHumanPosture = stand({ x: 2, y: 0, z: 0 }, 0);
  const floor: IPrepareSupportHeldFramesHeld = {
    limb: PREPARE_SUPPORT_HELD_FRAMES_LIMBS[0]!,
    contact: { part: "leftFoot", kind: "bear", placed: 0, identity: 0, limb: 0 },
    at: null,
  };
  const raised: IPrepareSupportHeldFramesHeld = { ...floor, at: { x: 0, y: 1, z: 0 } };
  for (const bind of [prepareSupportHeldFrames, prepareCachedHeldFrames]) {
    let bindings: number = 0;
    const counted: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...body.poseResolution,
        prepareBones(names: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand {
          ++bindings;
          return body.poseResolution.prepareBones(names);
        },
      },
    };
    const read: ReturnType<typeof bind> = bind(counted, undefined, new Set(["leftLeg"]));
    const initial: number = bindings;
    assert.equal(read(a, b, []).length, 0);
    assert.equal(bindings, initial);
    const first: IPrepareSupportHeldFramesHeldFrames = read(a, b, [floor])[0]!;
    assert.ok(!first.elevated);
    assert.ok(nclose(first.point[1].x - first.point[0].x, 2, 1e-12));
    const flat: number = bindings;
    const toe: IPrepareSupportHeldFramesHeldFrames = read(a, b, [raised])[0]!;
    assert.ok(toe.elevated && toe.pivot);
    assert.ok(nclose(toe.pivot.at[1].x - toe.pivot.at[0].x, 2, 1e-12));
    const prepared: number = bindings;
    if (bind === prepareSupportHeldFrames) assert.ok(flat > initial && prepared > flat);
    for (const held of [raised, floor, raised, floor]) {
      const reverse: IPrepareSupportHeldFramesHeldFrames = read(b, a, [held])[0]!;
      assert.equal(reverse.elevated, held === raised);
      assert.ok(nclose(reverse.point[1].x - reverse.point[0].x, -2, 1e-12));
      const still: IPrepareSupportHeldFramesHeldFrames = read(b, b, [held])[0]!;
      assert.ok(nclose(still.point[0].x, first.point[1].x, 1e-12));
    }
    assert.equal(bindings, prepared);
  }
});
