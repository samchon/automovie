import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { qclose } from "../../../../test/src/features/internal/qclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_kinematics_resolve_pose_map(): void {
  const head: IAutoMovieBone = bone("head", "spine", 0.25, 0);
  const rig: IAutoMovieSkeleton = {
    id: "rig",
    bones: [
      head,
      bone("spine", "hips", 0, 0.5),
      bone("hips", null, 0, 1),
      {
        ...bone("leftFoot", "hips", 0, -1),
        axes: {
          ...AutoMovieEngineDefaultJointAxes,
          twist: { x: 0, y: 0, z: 0 },
        },
      },
      {
        ...bone("leftHand", "leftLowerArm", 0, 0),
        axes: {
          ...AutoMovieEngineDefaultJointAxes,
          flexion: { x: 0, y: 0, z: 0 },
        },
      },
      bone("jaw", "jaw", 0, 0),
    ],
  };
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    AutoMovieEngineKinematics.prepareResolvePoseMap(
      rig,
      undefined,
      undefined,
      undefined,
      ["head", "leftHand", "head", "jaw"],
    );
  const source: IAutoMoviePose = {
    skeleton: rig.id,
    root: restAt(3, 0),
    joints: [joint("spine", -90), joint("spine", 90)],
  };
  const first: IAutoMovieResolvedBones = resolve(source);
  assert.deepEqual(
    Object.keys(first),
    [
    String(AutoMovieEngineBoneIndex.head),
],
    "only the head slot is returned",
  );
  const a: IAutoMovieResolvedBone = first[AutoMovieEngineBoneIndex.head]!;
  const second: IAutoMovieResolvedBones = resolve({
    ...source,
    root: null,
    joints: [],
  });
  const b: IAutoMovieResolvedBone = second[AutoMovieEngineBoneIndex.head]!;
  assert.ok(
    vclose(a.worldPosition, { x: 3, y: 1.5, z: -0.25 }, 1e-12) &&
    qclose(a.worldRotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, 1e-12),
    "the last spine joint rotates the head offset before root translation",
  );
  assert.ok(
    vclose(b.worldPosition, { x: 0.25, y: 1.5, z: 0 }, 1e-12) &&
    first !== second &&
    a !== b &&
    a.worldPosition !== b.worldPosition &&
    a.worldRotation !== b.worldRotation &&
    a.localRotation !== b.localRotation &&
    a.localRotation !== head.rest.rotation,
    "successive reads own all head transforms",
  );

  const foot: IAutoMovieJointPose = joint("leftFoot", 0);
  const hand: IAutoMovieJointPose = joint("leftHand", 0);
  assert.ok(
    throwsError(() => resolve({ ...source, joints: [foot, hand] }), "axes.twist") &&
    throwsError(() => resolve({ ...source, joints: [hand, foot] }), "axes.flexion"),
    "admission includes pruned and unreachable joints in authored order",
  );
}

function joint(bone: AutoMovieHumanoidBone, twist: number): IAutoMovieJointPose {
  return { bone, flexion: null, abduction: null, twist };
}

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  x: number,
  y: number,
): IAutoMovieBone {
  return { bone: name, parent, rest: restAt(x, y), constraint: null };
}

function restAt(x: number, y: number): IAutoMovieTransform {
  return {
    translation: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
