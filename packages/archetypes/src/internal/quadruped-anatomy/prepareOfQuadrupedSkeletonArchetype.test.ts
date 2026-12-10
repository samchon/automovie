import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineKinematics, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAngleRange, IAutoMovieArticulatedRig, IAutoMovieJointConstraint } from "@automovie/interface";

import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { readEquineJointLimits } from "../equine-body-placement/readEquineJointLimits";
import { prepareQuadrupedFrames } from "../quadruped-placement/prepareQuadrupedFrames";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";
import { prepareOfQuadrupedSkeletonArchetype } from "./prepareOfQuadrupedSkeletonArchetype";
import { prepareQuadrupedRigOrder } from "./prepareQuadrupedRigOrder";

type Bone = AutoMovieArchetypeQuadrupedBody.Bone;

function constraint(rig: IAutoMovieArticulatedRig<Bone>, bone: Bone): IAutoMovieJointConstraint {
  const joint = rig.bones.find((each) => each.bone === bone)?.joint;
  assert.ok(joint?.type === "spherical" && joint.limit.type === "clinical", `${bone} has a clinical limit`);
  if (joint?.type !== "spherical" || joint.limit.type !== "clinical") throw new Error(bone);
  return joint.limit.constraint;
}

function range(value: IAutoMovieAngleRange | null): readonly [number, number] {
  assert.ok(value !== null);
  return [value.min, value.max];
}

/** Asserts a joint range's ends within a nanodegree of the expected ones. */
function near(value: IAutoMovieAngleRange | null, expected: readonly [number, number], label: string): void {
  const [min, max] = range(value);
  assert.ok(Math.abs(min - expected[0]) <= 1e-9 && Math.abs(max - expected[1]) <= 1e-9, `${label} [${min}, ${max}]`);
}

describe("prepareOfQuadrupedSkeletonArchetype", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "bare" }, 19);
  const dog = AutoMovieArchetypeDog.create({ mass: 22 }, 19);

  test("reads the full quadruped hierarchy and reconstructs neutral world joint positions via FK", (): void => {
    const readRig = prepareOfQuadrupedSkeletonArchetype(horse);
    const rig = readRig(horse);
    const laid = QUADRUPED_SKELETON_BONES.filter((bone) => horse.parts.some((part) => part.id === bone));

    assert.equal(rig.id, `${horse.id}/quadruped`);
    assert.equal(rig.bones.length, laid.length);
    const parents = new Map(rig.bones.map((bone) => [bone.bone, bone.parent]));
    assert.equal(parents.get("trunk"), null);
    assert.equal(parents.get("hindquarters"), "trunk");
    assert.equal(parents.get("neck"), "trunk");
    assert.equal(parents.get("head"), "neck");
    assert.equal(parents.get("tail"), "hindquarters");
    assert.equal(parents.get("leftForeScapula"), "trunk");
    assert.equal(parents.get("leftForeHumerus"), "leftForeScapula");
    assert.equal(parents.get("leftHindFemur"), "hindquarters");
    assert.equal(parents.get("tailMiddle"), "tail");
    assert.equal(parents.get("tailTip"), "tailMiddle");

    // Forward kinematics at rest must recover the same bone positions on a second read.
    const reader = AutoMovieEngineKinematics.prepareArticulatedRig(rig);
    const frames = reader.demand().read();
    const again = AutoMovieEngineKinematics.prepareArticulatedRig(readRig(horse)).demand().read();
    // Translated to the skeleton's places, the reader's rest frames are the model's own bone frames.
    const model = prepareQuadrupedFrames(horse, QUADRUPED_SKELETON_BONES)(horse);
    const placed = prepareQuadrupedRigOrder(reader.bones).skeleton(frames);
    QUADRUPED_SKELETON_BONES.forEach((bone, index: number): void => {
      const read = placed[index];
      const built = model[index];
      assert.equal(read === undefined, built === undefined, bone);
      if (read !== undefined && built !== undefined)
        assert.ok(AutoMovieEngineVector3.distance(read.translation, built.translation) <= 1e-9, bone);
    });
    for (let i = 0; i < frames.length; ++i) {
      const a = frames[i];
      const b = again[i];
      assert.ok(a !== undefined && b !== undefined);
      assert.ok(AutoMovieEngineVector3.distance(a.translation, b.translation) <= 1e-12);
    }
  });

  test("hangs the jaw, the lip and the ears the animal lays from the head, and no face bone it does not lay", (): void => {
    for (const animal of [horse, dog]) {
      const rig = prepareOfQuadrupedSkeletonArchetype(animal)(animal);
      for (const bone of AutoMovieArchetypeQuadrupedBody.FACE) {
        const joint = rig.bones.find((each) => each.bone === bone);
        if (animal.parts.some((part) => part.id === bone)) assert.equal(joint?.parent, "head", `${animal.archetype} ${bone}`);
        else assert.equal(joint, undefined, `${animal.archetype} ${bone}`);
      }
    }
  });

  test("turns each joint on its bar's anatomical axes: flexion about the lateral axis square to the bar, twist along it", (): void => {
    const rig = prepareOfQuadrupedSkeletonArchetype(horse)(horse);
    const frames = prepareQuadrupedFrames(horse, QUADRUPED_SKELETON_BONES)(horse);
    for (const { bone, joint } of rig.bones) {
      assert.equal(joint.type, "spherical");
      if (joint.type !== "spherical") continue;
      const frame = frames[QUADRUPED_SKELETON_BONES.indexOf(bone)]!;
      const flexion = AutoMovieEngineQuaternion.rotateVector(frame.rotation, joint.axes.flexion);
      const twist = AutoMovieEngineQuaternion.rotateVector(frame.rotation, joint.axes.twist);
      const along = AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 });
      const lateral = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract({ x: 1, y: 0, z: 0 }, AutoMovieEngineVector3.scale(along, along.x)),
      );
      assert.ok(AutoMovieEngineVector3.distance(twist, along) <= 1e-12, bone);
      assert.ok(AutoMovieEngineVector3.distance(flexion, lateral) <= 1e-12, bone);
    }
  });

  test("bounds each measured joint by the dm_control dog's ranges and keeps the rest inside them", (): void => {
    for (const animal of [horse, dog]) {
      const rig = prepareOfQuadrupedSkeletonArchetype(animal)(animal);
      for (const { bone, joint } of rig.bones) {
        if (joint.type !== "spherical") continue;
        if (bone === "trunk" || bone === "lip" || bone === "leftEar" || bone === "rightEar") {
          assert.equal(joint.limit.type, "free", `${animal.archetype} ${bone}`);
          continue;
        }
        const box = constraint(rig, bone);
        for (const axis of ["flexion", "abduction", "twist"] as const) {
          const [min, max] = range(box[axis]);
          assert.ok(min <= 0 && 0 <= max && -180 <= min && max <= 180, `${animal.archetype} ${bone} ${axis} [${min}, ${max}]`);
        }
      }
      // The rest reads within every bound.
      assert.doesNotThrow(() => AutoMovieEngineKinematics.prepareArticulatedRig(rig).demand().read());
    }
    const rig = prepareOfQuadrupedSkeletonArchetype(dog)(dog);
    // The knee and the wrist turn about the dog's right, so their ranges change sign.
    near(constraint(rig, "leftHindTibia").flexion, [-10, 120], "knee");
    near(constraint(rig, "leftForeCannon").flexion, [-10, 110], "wrist");
    near(constraint(rig, "leftHindFemur").flexion, [-130, 60], "hip");
    // The hip abducts about the dog's forward axis on the left and its backward axis on the right.
    near(constraint(rig, "leftHindFemur").abduction, [-90, 30], "left hip");
    near(constraint(rig, "rightHindFemur").abduction, [-30, 90], "right hip");
    // The lumbar chain's four extending joints, carried by one coarse joint.
    near(constraint(rig, "hindquarters").flexion, [-98, 98], "lumbar");
    // The atlas nods about the dog's right; the knee's other axes turn with the coarse bar.
    near(constraint(rig, "head").flexion, [-30, 15], "atlas");
    near(constraint(rig, "leftHindTibia").twist, [-180, 180], "knee twist");
  });

  test("bounds an equid's measured distal joint by the clinical included angles at its own rest", (): void => {
    const rig = prepareOfQuadrupedSkeletonArchetype(horse)(horse);
    const frames = prepareQuadrupedFrames(horse, QUADRUPED_SKELETON_BONES)(horse);
    const [min, max] = range(constraint(rig, "leftForeCannon").flexion);
    const limits = readEquineJointLimits("leftForeCannon").limits;
    assert.ok(limits !== null && limits.side === "caudal");
    // The carpus's palmar angle at rest, from the forearm up to the cannon down through the back of the limb.
    const up = AutoMovieEngineQuaternion.rotateVector(frames[QUADRUPED_SKELETON_BONES.indexOf("leftForeRadius")]!.rotation, { x: 0, y: -1, z: 0 });
    const down = AutoMovieEngineQuaternion.rotateVector(frames[QUADRUPED_SKELETON_BONES.indexOf("leftForeCannon")]!.rotation, { x: 0, y: 1, z: 0 });
    const toward = (v: { x: number; y: number; z: number }): number => (Math.atan2(-v.z, v.y) * 180) / Math.PI;
    const rest = (((toward(down) - toward(up)) % 360) + 360) % 360;
    assert.ok(Math.abs(min - (rest - limits.extension)) <= 1e-9 && Math.abs(max - (rest - limits.flexion)) <= 1e-9, `[${min}, ${max}] at rest ${rest}`);
    // The dog's carpus keeps the dm_control wrist.
    const dogRig = prepareOfQuadrupedSkeletonArchetype(dog)(dog);
    near(constraint(dogRig, "leftForeCannon").flexion, [-10, 110], "dog wrist");
  });
});
