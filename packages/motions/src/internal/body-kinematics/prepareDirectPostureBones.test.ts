import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareDirectPostureBones } from "./prepareDirectPostureBones";

test("binds its bone demand once and poses any posture without binding another", async () => {
  const original: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const demands: string[] = [];
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    poseResolution: {
      ...original.poseResolution,
      prepareBones(requested: readonly AutoMovieHumanoidBone[]) {
        demands.push(requested.join(","));
        return original.poseResolution.prepareBones(requested);
      },
    },
  };
  const requested: readonly AutoMovieHumanoidBone[] = ["rightHand", "head"];
  const bones = prepareDirectPostureBones(body, requested);
  assert.equal(demands.filter((key: string): boolean => key === requested.join(",")).length, 1);
  const prepared: number = demands.length;
  const posture: IAutoMovieMotionHumanPosture = motionActionContext(original, {}).entry.posture;
  const hand: number = AutoMovieCoreBoneIndex.rightHand;
  const head: number = AutoMovieCoreBoneIndex.head;
  const still: IAutoMovieResolvedBones = bones(posture);
  const shifts: readonly number[] = [0.5, -1, 0, 2, 0.5];
  for (const dx of shifts) {
    const moved: IAutoMovieResolvedBones = bones({
      ...posture,
      root: { ...posture.root, x: posture.root.x + dx },
    });
    // The whole chain rides the root: each requested bone moves by the shift.
    for (const index of [hand, head])
      assert.ok(
        AutoMovieCoreVector3.distance(
          moved[index]!.worldPosition,
          AutoMovieCoreVector3.add(still[index]!.worldPosition, { x: dx, y: 0, z: 0 }),
        ) < 1e-9,
        `dx=${dx}`,
      );
  }
  assert.ok(AutoMovieCoreVector3.distance(bones(posture)[hand]!.worldPosition, still[hand]!.worldPosition) < 1e-12);
  // Posing, shifted and repeated, binds no further demand.
  assert.equal(demands.length, prepared);
});
