import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { humanLimbChain } from "./humanLimbChain";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { replayHumanLimbAlternative } from "./replayHumanLimbAlternative";

test("a free bend supplies a swivel only when the original target replays clear", () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {
      leftUpperArm: [65, 30, -15],
      leftLowerArm: [85, 0, 0],
      rightUpperArm: [65, 30, -15],
      rightLowerArm: [85, 0, 0],
      leftUpperLeg: [45, 10, -8],
      leftLowerLeg: [75, 0, 0],
      rightUpperLeg: [45, 10, -8],
      rightLowerLeg: [75, 0, 0],
    },
    limbs: {},
  }).pose;
  const alternative: IAutoMovieSeededChainFit = { pose, seed: null, unseeded: "alternative" };
  const frames = body.poseResolution.resolveMap(pose);
  for (const limb of ["leftArm", "rightArm", "leftLeg", "rightLeg"] as const) {
    const chain = humanLimbChain(limb);
    const goal: IAutoMovieHumanLimbGoal = {
      point: frames[AutoMovieCoreBoneIndex[chain.effector]]!.worldPosition,
      bend: frames[AutoMovieCoreBoneIndex[chain.lower]]!.worldPosition,
    };
    const fit = prepareHumanLimbFit(body, chain);
    const recovered = replayHumanLimbAlternative(fit(pose, goal), goal.point, alternative);
    assert.ok(recovered.seed !== null, limb);
    const displayed = body.poseResolution.resolveMap(recovered.pose);
    assert.ok(vclose(displayed[AutoMovieCoreBoneIndex[chain.effector]]!.worldPosition, goal.point, 1e-8));
    assert.ok(vclose(displayed[AutoMovieCoreBoneIndex[chain.lower]]!.worldPosition, goal.bend, 1e-8));
    const blocked = fit(pose, goal, (): number => 1);
    assert.equal(replayHumanLimbAlternative(blocked, goal.point, alternative), alternative);
    assert.equal(replayHumanLimbAlternative(fit(pose, goal), { ...goal.point, z: 5 }, alternative), alternative);
  }
});
