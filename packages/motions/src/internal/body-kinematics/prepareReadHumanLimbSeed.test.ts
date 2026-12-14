import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { mirrorHumanLimb } from "../bone-symmetry/mirrorHumanLimb";
import { mirrorHumanPose } from "../bone-symmetry/mirrorHumanPose";
import { humanLimbChain } from "../limb-chain-placement/humanLimbChain";
import { prepareHumanLimbRequest } from "../limb-chain-placement/prepareHumanLimbRequest";
import { preparePoseBones } from "./preparePoseBones";
import { prepareReadHumanLimbSeed } from "./prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

test("reads a left limb's seed as the right limb's seed of the mirrored pose", async () => {
  const body = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 }, yaw: 0, pitch: 0, roll: 0,
    joints: { leftUpperArm: [40, 20, 10], leftLowerArm: [60, 0, 0], leftUpperLeg: [30, 5, 0], leftLowerLeg: [50, 0, 0] },
    limbs: {},
  };
  const pose = prepareResolveHumanPosture(body)(posture).pose;
  const mirrored = mirrorHumanPose(pose);
  for (const [left, right] of [["leftArm", "rightArm"], ["leftLeg", "rightLeg"]] as const) {
    const a = prepareReadHumanLimbSeed(body, left)(pose);
    const b = prepareReadHumanLimbSeed(body, right)(mirrored);
    assert.ok(a !== null && b !== null);
    assert.equal(a.branch, b.branch);
    assert.ok(Math.abs(a.swivel - b.swivel) < 1e-9, left);
  }
});

test("hoisted limb seed reader matches engine prepareReadHingedChainSeed across varied poses and orderings", async () => {
  const body = await humanFixtureBody("m-average");
  const resolve = prepareResolveHumanPosture(body);
  const fixtures: readonly IAutoMovieMotionHumanPosture[] = [
    {
      root: { x: 0, y: body.measure.hipHeight, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {
        spine: [12, -5, 8],
        chest: [8, 4, -10],
        leftShoulder: [4, 6, 0],
        leftUpperArm: [65, 30, -15],
        leftLowerArm: [85, 0, 25],
        rightShoulder: [-3, 5, 0],
        rightUpperArm: [-20, 45, 30],
        rightLowerArm: [110, 0, -20],
        leftUpperLeg: [45, 10, -8],
        leftLowerLeg: [75, 0, 0],
        rightUpperLeg: [-10, 8, 5],
        rightLowerLeg: [25, 0, 0],
      },
      limbs: {},
    },
    {
      root: { x: 1.25, y: 0.55, z: -0.8 },
      yaw: 135,
      pitch: 22,
      roll: -14,
      joints: {
        spine: [-8, 10, -12],
        chest: [15, -6, 18],
        leftUpperArm: [110, 15, 40],
        leftLowerArm: [35, 0, -10],
        rightUpperArm: [25, 70, -25],
        rightLowerArm: [50, 0, 45],
        leftUpperLeg: [80, 15, 12],
        leftLowerLeg: [105, 0, 0],
        rightUpperLeg: [55, 5, -10],
        rightLowerLeg: [90, 0, 0],
      },
      limbs: {},
    },
  ];
  const poses: IAutoMoviePose[] = fixtures.map((posture) => resolve(posture).pose);

  const limbs: readonly AutoMovieHumanLimb[] = [
    "leftArm",
    "rightArm",
    "leftLeg",
    "rightLeg",
  ];
  for (const limb of limbs) {
    const left: boolean = limb === "leftArm" || limb === "leftLeg";
    const side: AutoMovieHumanLimb = left ? mirrorHumanLimb(limb) : limb;
    const chain = humanLimbChain(side);
    const effector = AutoMovieEngineBoneIndex[chain.effector];
    const bones = preparePoseBones(body, [chain.effector]);
    const request = prepareHumanLimbRequest(body, side);
    const hoisted = prepareReadHumanLimbSeed(body, limb);

    const expected: (IAutoMovieSwivelSeed | null)[] = poses.map((pose) => {
      const image = left ? mirrorHumanPose(pose) : pose;
      const end = bones(image)[effector]!;
      const reference = AutoMovieEngineMotionKinematics.prepareReadHingedChainSeed(
        request(image, { point: end.worldPosition, bend: end.worldPosition }),
      );
      const upper = image.joints.find((j) => j.bone === chain.upper)!;
      const lower = image.joints.find((j) => j.bone === chain.lower)!;
      return reference(end.worldPosition, upper, lower);
    });

    for (const index of [0, 1, 1, 0]) {
      const actual = hoisted(poses[index]!);
      const want = expected[index]!;
      assert.ok(actual !== null && want !== null, `${limb}[${index}]`);
      assert.equal(actual.branch, want.branch, `${limb}[${index}] branch`);
      assert.equal(actual.twist, want.twist, `${limb}[${index}] twist`);
      assert.ok(
        Math.abs(actual.swivel - want.swivel) <= 1e-12,
        `${limb}[${index}] swivel ${actual.swivel} vs ${want.swivel}`,
      );
    }
  }
});
