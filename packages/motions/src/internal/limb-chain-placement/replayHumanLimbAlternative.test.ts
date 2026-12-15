import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { humanLimbChain } from "./humanLimbChain";
import { prepareFitHumanLimbContact } from "./prepareFitHumanLimbContact";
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
    // A new target reached by moving only the hinge has a different
    // root-to-end axis. The upper joint and elbow or knee can stay put.
    const moved: IAutoMoviePose = {
      ...pose,
      joints: pose.joints.map((joint) => joint.bone === chain.lower
        ? { ...joint, flexion: (joint.flexion ?? 0) + 10 } : joint),
    };
    const next: IAutoMovieVector3 =
      body.poseResolution.resolveMap(moved)[AutoMovieCoreBoneIndex[chain.effector]]!.worldPosition;
    assert.ok(AutoMovieCoreVector3.distance(next, goal.point) > 0.01);
    const redirected: IAutoMovieSeededChainFit =
      replayHumanLimbAlternative(fit(pose, goal), next, alternative);
    assert.ok(redirected.seed !== null, limb);
    const posed = body.poseResolution.resolveMap(redirected.pose);
    assert.ok(vclose(posed[AutoMovieCoreBoneIndex[chain.lower]]!.worldPosition, goal.bend, 1e-8));
    assert.ok(vclose(posed[AutoMovieCoreBoneIndex[chain.effector]]!.worldPosition, next, 1e-8));
    const blocked = fit(pose, goal, (): number => 1);
    assert.equal(replayHumanLimbAlternative(blocked, goal.point, alternative), alternative);
    assert.equal(replayHumanLimbAlternative(fit(pose, goal), { ...goal.point, z: 5 }, alternative), alternative);
    if (limb !== "rightArm" && limb !== "leftArm") continue;
    const contact: IAutoMovieVector3 = { x: 0, y: -0.06, z: 0.02 };
    const rotation = frames[AutoMovieCoreBoneIndex[chain.effector]]!.worldRotation;
    const anchor: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      goal.point,
      AutoMovieCoreQuaternion.rotateVector(rotation, contact),
    );
    const socket: IAutoMovieHumanLimbGoal = { ...goal, contact, rotation };
    const workspace: ReturnType<typeof fit> = fit(pose, socket);
    const select: ReturnType<typeof prepareFitHumanLimbContact> =
      prepareFitHumanLimbContact(limb === "leftArm" ? "left" : "right", false, true);
    const bend = (): IAutoMovieSeededChainFit => alternative;
    const hit: IAutoMovieSeededChainFit = select(workspace, socket, bend);
    assert.ok(hit.seed !== null);
    // A free socket was solved at the shown rotation, after the original
    // request turned the wrist thirty degrees away from it.
    const asked = AutoMovieCoreQuaternion.multiply(rotation,
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30));
    const free: IAutoMovieHumanLimbGoal = {
      ...socket,
      rotation: asked,
      point: AutoMovieCoreVector3.subtract(anchor, AutoMovieCoreQuaternion.rotateVector(asked, contact)),
    };
    const selected = select(fit(pose, free), free, bend);
    assert.ok(selected.seed !== null);
    const freeHand = body.poseResolution.resolveMap(selected.pose)[AutoMovieCoreBoneIndex[chain.effector]]!;
    assert.ok(vclose(AutoMovieCoreVector3.add(
      freeHand.worldPosition, AutoMovieCoreQuaternion.rotateVector(freeHand.worldRotation, contact),
    ), anchor, 1e-8));
    const pivot = replayHumanLimbAlternative(
      fit(pose, { ...socket, rotation: asked }), goal.point, alternative,
      { contact, rotation, anchor },
    );
    assert.ok(pivot.seed !== null);
    const end = body.poseResolution.resolveMap(pivot.pose)[AutoMovieCoreBoneIndex[chain.effector]]!;
    assert.ok(vclose(AutoMovieCoreVector3.add(
      end.worldPosition, AutoMovieCoreQuaternion.rotateVector(end.worldRotation, contact),
    ), anchor, 1e-8));
    assert.equal(select(fit(pose, socket, (): number => 1), socket, bend), alternative);
    assert.equal(select(workspace, socket, bend, { ...hit.seed, tolerance: 0.01 }), alternative);
    assert.equal(replayHumanLimbAlternative(workspace, goal.point, alternative, {
      contact, rotation, anchor: { ...anchor, y: anchor.y + 0.01 },
    }), alternative);
  }
});
