import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { pullTurn } from "./prepare-wardrobe-foot/pullTurn";
import { prepareWardrobeFootHeldArm } from "./prepareWardrobeFootHeldArm";

/**
 * A material gate can force a different wrist twist and retain the contact.
 */
test("finds a turn and elbow swivel when the entered wrist twist is blocked", async () => {
  const body = await humanFixtureBody("m-average");
  const stood = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...stood.entry.posture,
    joints: {
      ...stood.entry.posture.joints,
      rightUpperArm: [0, 40, 0],
      rightLowerArm: [55, 0, 0],
    },
    limbs: { ...stood.entry.posture.limbs },
  };
  delete posture.limbs.rightArm;
  const entry = motionActionContext(body, {}, { posture }).entry;
  const readWrist = preparePoseBones(body, ["rightHand"]);
  const index = AutoMovieCoreBoneIndex.rightHand;
  const wrist = readWrist(entry.pose)[index]!;
  const elbow: NonNullable<ReturnType<typeof readWrist>[number]> = preparePoseBones(body, ["rightLowerArm"])(entry.pose)[AutoMovieCoreBoneIndex.rightLowerArm]!;
  const contact = { x: 0, y: 0, z: 0 };
  const normal = { x: 0, y: 0, z: 1 };
  const goal: IAutoMovieHumanLimbGoal = {
    point: wrist.worldPosition,
    rotation: wrist.worldRotation,
    bend: elbow.worldPosition,
    contact,
    freedom: { type: "slab", normal, turn: { from: -40, to: 40 } },
  };
  const angle = (pose: typeof entry.pose): number =>
    pullTurn(wrist.worldRotation, readWrist(pose)[index]!.worldRotation, normal);
  const fit: ReturnType<typeof prepareWardrobeFootHeldArm> = prepareWardrobeFootHeldArm(body, "right");
  const admitted = fit(
    entry.pose, goal, undefined, (pose) => Math.abs(angle(pose)) > 12,
  );
  assert.ok(admitted);
  const turned = Math.abs(angle(admitted.pose));
  assert.ok(12 < turned && turned <= 40 + AutoMovieCoreRomTolerance);
  assert.ok(AutoMovieCoreVector3.distance(admitted.wrist.point, goal.point) <= AutoMovieCoreFilmTolerance.SITE);
  // The same fixed wrist is reachable bare, but cannot carry a solid
  // centred inside the chest, whatever swivel the elbow chooses.
  const fixed: IAutoMovieHumanLimbGoal = { ...goal, freedom: { type: "fixed" } };
  assert.ok(fit(entry.pose, fixed));
  const chest: IAutoMovieMotionHumanColliders.IPlaced | undefined =
    prepareHumanColliderPlacement(body)(preparePoseBones(body)(entry.pose)).find(
      (part: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        part.bone === "chest" && part.shapes.length > 0,
    );
  assert.ok(chest);
  const shape: IAutoMoviePhysicalShape = chest.shapes[0]!;
  const centre: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareCompose(chest.pose)(shape.transform);
  const blocker: IAutoMovieMotionHumanColliders.IFramed = {
    pose: AutoMovieCoreRigidTransform.prepareRelative(AutoMovieCoreRigidTransform.bone(wrist))(centre),
    shapes: [{
      kind: "sphere", id: "held", material: shape.material, radius: 0.01,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  };
  assert.equal(fit(entry.pose, fixed, undefined, undefined, blocker), undefined);
});
