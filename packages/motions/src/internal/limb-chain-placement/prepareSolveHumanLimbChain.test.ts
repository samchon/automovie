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
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { mirrorHumanLimbGoal } from "../bone-symmetry/mirrorHumanLimbGoal";
import { mirrorHumanPose } from "../bone-symmetry/mirrorHumanPose";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareSolveHumanLimbChain } from "./prepareSolveHumanLimbChain";
import { prepareSolveHumanLimbFit } from "./prepareSolveHumanLimbFit";

describe("prepareSolveHumanLimbChain", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(
    prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0),
  ).pose;
  const standing: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  function at(
    bones: IAutoMovieResolvedBones,
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieResolvedBone {
    return bones[AutoMovieCoreBoneIndex[bone]]!;
  }

  test("a hand in front of the body is placed on its point and continues from its seed", () => {
    const solve = prepareSolveHumanLimbChain(body, "rightArm", "key");
    const shoulder: IAutoMovieVector3 = at(
      standing,
      "rightUpperArm",
    ).worldPosition;
    for (const offset of [
      { x: 0, y: -0.1, z: 0.4 },
      { x: -0.2, y: 0.1, z: 0.35 },
      { x: 0.15, y: -0.2, z: 0.35 },
    ]) {
      const goal: IAutoMovieHumanLimbGoal = {
        point: AutoMovieCoreVector3.add(shoulder, offset),
        bend: AutoMovieCoreVector3.add(shoulder, { x: -0.2, y: -0.5, z: 0 }),
      };
      const fitted: IAutoMovieSeededChainFit = solve(
        pose,
        goal,
        [],
        undefined,
        undefined,
      );
      assert.ok(fitted.seed !== null);
      function hand(fit: IAutoMovieSeededChainFit): IAutoMovieVector3 {
        return at(body.poseResolution.resolveMap(fit.pose), "rightHand")
          .worldPosition;
      }
      assert.ok(AutoMovieCoreVector3.distance(hand(fitted), goal.point) < 1e-3);
      // Placing the stored swivel again shows the same arm.
      const again: IAutoMovieSeededChainFit = solve(
        pose,
        goal,
        [],
        undefined,
        { ...fitted.seed, tolerance: 0.01, prescribed: true },
      );
      for (const bone of ["rightLowerArm", "rightHand"] as const)
        assert.ok(
          AutoMovieCoreVector3.distance(
            at(body.poseResolution.resolveMap(again.pose), bone).worldPosition,
            at(body.poseResolution.resolveMap(fitted.pose), bone).worldPosition,
          ) < 1e-3,
        );
    }
  });

  test("the left limb mirrors the right", () => {
    const shoulder: IAutoMovieVector3 = at(
      standing,
      "rightUpperArm",
    ).worldPosition;
    const goal: IAutoMovieHumanLimbGoal = {
      point: AutoMovieCoreVector3.add(shoulder, { x: 0.05, y: -0.1, z: 0.4 }),
      bend: AutoMovieCoreVector3.add(shoulder, { x: -0.2, y: -0.5, z: 0 }),
    };
    const right: IAutoMovieSeededChainFit = prepareSolveHumanLimbFit({
      body,
      limb: "rightArm",
      policy: "key",
      frame: "world",
    })({ pose, goal, placed: [], admitted: true });
    const left: IAutoMovieSeededChainFit = prepareSolveHumanLimbFit({
      body,
      limb: "leftArm",
      policy: "key",
      frame: "world",
    })({
      pose: mirrorHumanPose(pose),
      goal: mirrorHumanLimbGoal(goal),
      placed: [],
      admitted: true,
    });
    const a: IAutoMovieVector3 = at(
      body.poseResolution.resolveMap(right.pose),
      "rightLowerArm",
    ).worldPosition;
    const b: IAutoMovieVector3 = at(
      body.poseResolution.resolveMap(left.pose),
      "leftLowerArm",
    ).worldPosition;
    assert.ok(Math.abs(a.x + b.x) < 1e-3);
    assert.ok(Math.abs(a.y - b.y) < 1e-3 && Math.abs(a.z - b.z) < 1e-3);
  });

  test("a planted sole keeps its point on the floor while the hips come down", () => {
    const solve = prepareSolveHumanLimbChain(body, "rightLeg", "key");
    const foot: IAutoMovieResolvedBone = at(standing, "rightFoot");
    const contact: IAutoMovieVector3 = { x: 0, y: -0.05, z: 0.1 };
    const sole: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      foot.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(foot.worldRotation, contact),
    );
    for (const drop of [0.05, 0.15, 0.25]) {
      const root: NonNullable<IAutoMoviePose["root"]> = pose.root!;
      const lowered: IAutoMoviePose = {
        ...pose,
        root: {
          ...root,
          translation: AutoMovieCoreVector3.add(root.translation, {
            x: 0,
            y: -drop,
            z: 0,
          }),
        },
      };
      const knee: IAutoMovieVector3 = at(standing, "rightLowerLeg").worldPosition;
      const fitted: IAutoMovieSeededChainFit = solve(
        lowered,
        {
          point: foot.worldPosition,
          rotation: foot.worldRotation,
          contact,
          bend: AutoMovieCoreVector3.add(knee, { x: 0, y: 0, z: 1 }),
        },
        [],
        undefined,
        undefined,
      );
      const placed: IAutoMovieResolvedBone = at(
        body.poseResolution.resolveMap(fitted.pose),
        "rightFoot",
      );
      assert.ok(
        AutoMovieCoreVector3.distance(
          AutoMovieCoreVector3.add(
            placed.worldPosition,
            AutoMovieCoreQuaternion.rotateVector(placed.worldRotation, contact),
          ),
          sole,
        ) < 1e-3,
      );
    }
  });
});
