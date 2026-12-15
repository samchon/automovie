import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { prepareSelectHumanPostureGoals } from "./prepareSelectHumanPostureGoals";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";

/**
 * How near a planted end joint stays to its goal, metres: a millimetre, the
 * goal tolerance a limb is solved to (`HUMAN_ARM_TRAJECTORY_TOLERANCE`).
 */
const SLIP: number = 1e-3;

/** The pelvis's sway: offsets of the root from standing, metres, within reach. */
const SWAY: readonly IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 0.04, y: -0.03, z: 0.02 },
  { x: -0.03, y: -0.06, z: -0.02 },
  { x: 0.02, y: -0.08, z: 0.05 },
];

/*
 * A plant and a hold do not slip: a posture's planted limb goal puts the limb's
 * end joint on the goal's point (`resolveHumanPosture`, the two-bone fit of
 * each goal), so while the pelvis sways over a planted foot and a hand held on
 * a fixed point, the ankle and the wrist stay where they were planted.
 *
 * The body is built whole (`humanFixtureBody`): the resolve reads its rig, its
 * limb chains and its ROM projection.
 *
 * Scenarios, the average man standing, his left foot planted where it stands
 * and his left hand held 0.2 m ahead of where it hangs:
 *
 * 1. At every sway of the root (up to 8 cm down and 5 cm aside) the left foot's
 *    joint lies within a millimetre of its planted point.
 * 2. So does the left hand's, on its held point.
 */
test("keeps a planted end joint on its goal while the pelvis sways", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const poseBones = preparePoseBones(body);
  const resolve = prepareResolveHumanPosture(body);
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const rest: IAutoMovieResolvedBones = poseBones(resolve(standing).pose);
  function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return rest[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
  }
  const foot: IAutoMovieVector3 = at("leftFoot");
  const knee: IAutoMovieVector3 = at("leftLowerLeg");
  const wrist: IAutoMovieVector3 = at("leftHand");
  const elbow: IAutoMovieVector3 = at("leftLowerArm");
  const held: IAutoMovieVector3 = {
    x: wrist.x,
    y: wrist.y + 0.1,
    z: wrist.z + 0.2,
  };
  const feet = prepareResolveHumanPosture(body, ["leftFoot", "rightToes"]);
  const select = prepareSelectHumanPostureGoals(body, ["leftFoot", "rightToes"]);
  const hand: IAutoMovieHumanLimbGoal = {
    point: held,
    bend: elbow,
    planted: true,
    contact: { x: 0, y: 0, z: 0.04 },
    rotation: rest[AutoMovieCoreBoneIndex.leftHand]!.worldRotation,
  };
  const contact: IAutoMovieMotionHumanPosture = {
    ...standing,
    root: { ...standing.root, y: standing.root.y - 0.04 },
    limbs: {
      leftLeg: { point: foot, bend: { ...knee, z: knee.z + 0.3 }, planted: true },
      rightLeg: { point: at("rightFoot"), bend: { ...at("rightLowerLeg"), z: knee.z + 0.3 } },
      leftArm: hand,
    },
  };
  assert.equal(select(contact).leftArm, undefined);
  const projected = feet(contact);
  const full = resolve(contact);
  const actual = poseBones(projected.pose);
  const expected = poseBones(full.pose);
  for (const bone of ["leftFoot", "rightToes"] as const) {
    const index: number = AutoMovieCoreBoneIndex[bone];
    assert.ok(vclose(actual[index]!.worldPosition, expected[index]!.worldPosition, 0));
  }
  assert.equal(projected.seeds.leftArm, undefined);
  for (const goal of [
    { ...hand, on: "chest" as const },
    { ...hand, clear: [] },
    { ...hand, seed: { branch: 0, swivel: 0 } },
  ]) {
    const limbs = { ...contact.limbs, leftArm: goal };
    assert.equal(select({ ...contact, limbs }), limbs);
  }
  assert.equal(select({ ...contact, digits: {} }), contact.limbs);
  assert.equal(prepareSelectHumanPostureGoals(body, ["leftFoot", "rightToes", "leftHand"])(contact), contact.limbs);
  const swayed: IAutoMovieResolvedBones[] = SWAY.map(
    (d: IAutoMovieVector3): IAutoMovieResolvedBones =>
      poseBones(
        resolve({
          ...standing,
          root: {
            x: standing.root.x + d.x,
            y: standing.root.y + d.y,
            z: standing.root.z + d.z,
          },
          limbs: {
            leftLeg: {
              point: foot,
              bend: { x: knee.x, y: knee.y, z: knee.z + 0.3 },
              planted: true,
            },
            leftArm: {
              point: held,
              bend: { x: elbow.x + 0.1, y: elbow.y, z: elbow.z - 0.1 },
              planted: true,
            },
          },
        }).pose,
      ),
  );

  // 1. The planted foot.
  assert.ok(swayed.every((bones: IAutoMovieResolvedBones): boolean =>
      vclose(
        bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition,
        foot,
        SLIP,
      ),
    ), "the planted foot does not slip");

  // 2. The held hand.
  assert.ok(swayed.every((bones: IAutoMovieResolvedBones): boolean =>
      vclose(
        bones[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
        held,
        SLIP,
      ),
    ), "the held hand does not slip");
});
