import type { IAutoMovieResolvedBone, IAutoMovieRigCoupling, IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import { HUMAN_JOINT_LIMITS } from "../humanoid-rom/HUMAN_JOINT_LIMITS";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { deriveHumanTubeRig } from "../test/skin-rig/deriveHumanTubeRig";
import { placeClinicalBones } from "../test/skin-rig/placeClinicalBones";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { placeHumanBones } from "./placeHumanBones";
import { stateHumanSkinRig } from "./stateHumanSkinRig";

const FACE: readonly string[] = ["jaw", "leftEye", "rightEye"];

test("the jaw turns to either side as far as its farthest channel", (): void => {
  const rig: IHumanDerivedSkinRig = deriveHumanTubeRig(createHumanTubeConstruction(), (jaw) => ({
    ...jaw,
    channels: jaw.channels.map((channel, index) => ({
      ...channel, abduction: index === 1 ? -7 : 0, twist: index === 2 ? -5 : 0,
    })),
  }));
  const limits: IHumanJointLimits = rig.skeleton.bones.find(({ bone }) => bone === "jaw")!.constraint!;
  assert.deepEqual(limits.abduction, { min: -7, max: 7 });
  assert.deepEqual(limits.twist, { min: -5, max: 5 });
});

test("the skin's body moves within the limits that motion reads", (): void => {
  const rig: IHumanDerivedSkinRig = deriveHumanTubeRig();
  for (const { bone, constraint } of rig.skeleton.bones)
    if (bone !== "hips" && !FACE.includes(bone))
      assert.equal(constraint, HUMAN_JOINT_LIMITS[bone]);
  assert.deepEqual(rig.skeleton.follows.map(({ bone }) => bone), ["leftShoulder", "rightShoulder"]);
  const couplings: readonly IAutoMovieRigCoupling[] = stateHumanSkinRig({
    ...rig, skeleton: { ...rig.skeleton, helpers: [], floors: [] }, expressionJoints: [],
  }).rig.couplings!;
  // The turn that the joints of the trunk share.
  assert.equal(couplings.filter(({ id }) => id.startsWith("sum.")).length, 1);
  // The shins that turn with their knees.
  assert.deepEqual(
    couplings.flatMap((one) => one.type === "table" && one.follower.of.endsWith("LowerLeg") ? [one.follower.of] : []),
    ["leftLowerLeg", "rightLowerLeg"],
  );
});

test("each joint stands where it is registered and lies as the segment of its own side", (): void => {
  const body: IRegisteredHumanConstruction = createHumanTubeConstruction();
  const oblique: IAutoMovieHumanSegmentFrame = {
    origin: [0, 0, 0], axes: [[0.8, 0, 0.6], [0, 1, 0], [-0.6, 0, 0.8]],
  };
  const rig: IHumanDerivedSkinRig = deriveHumanTubeRig({
    ...body, frames: new Map([...body.frames, ["hand", oblique]]),
  });
  const bones: ReadonlyMap<string, IAutoMovieResolvedBone> = new Map(
    placeHumanBones(rig.skeleton.bones).map((bone) => [bone.bone, bone]),
  );
  for (const { bone, worldPosition } of bones.values()) {
    const [x, y, z] = rig.jointPositions.get(bone)!;
    assert.ok(AutoMovieGeometryVector3.distance(worldPosition, { x, y, z }) < 1e-12, bone);
  }
  const frontOf = (bone: string): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(bones.get(bone)!.worldRotation, { x: 1, y: 0, z: 0 });
  const [left] = body.leftFrames.get("hand")!.axes;
  assert.ok(AutoMovieGeometryVector3.distance(frontOf("rightHand"), { x: 0.8, y: 0, z: 0.6 }) < 1e-12);
  assert.ok(AutoMovieGeometryVector3.distance(frontOf("leftHand"), { x: left[0], y: left[1], z: left[2] }) < 1e-12);
  for (const bone of FACE)
    assert.ok(AutoMovieGeometryVector3.distance(frontOf(bone), { x: 1, y: 0, z: 0 }) < 1e-12, bone);
});

test("hip abduction carries the knee outward through seated flexion", (): void => {
  const rig: IHumanDerivedSkinRig = deriveHumanTubeRig();
  for (const side of ["left", "right"] as const) {
    // How far the knee stands outward of the hip, metres.
    const outward = (flexion: number, abduction: number): number => {
      const bones: readonly IAutoMovieResolvedBone[] = placeClinicalBones(rig, {
        [`${side}UpperLeg`]: [flexion, abduction, 0],
      });
      const [hip, knee] = ["UpperLeg", "LowerLeg"].map((bone): number =>
        bones.find((entry) => entry.bone === `${side}${bone}`)!.worldPosition.z);
      return (side === "right" ? 1 : -1) * (knee! - hip!);
    };
    for (const abduction of [-20, 0, 20])
      for (const flexion of [90, 95]) {
        // A turn about the pelvis' lateral axis keeps the lateral distance.
        const drift: number = outward(flexion, abduction) - outward(0, abduction);
        assert.ok(Math.abs(drift) < 1e-9, `${side} at ${flexion}°, ${abduction}° drifted ${drift} m`);
      }
    assert.ok(outward(90, -20) < outward(90, 0) && outward(90, 0) < outward(90, 20));
  }
});
