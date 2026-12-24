import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IDigitRig } from "./IDigitRig";

// The wrist and its ancestors are fixed throughout a fit. Compose that
// prefix once per source pose and use it as the root of the edited chain.
export function prepareDigitRig(
  skeleton: IAutoMovieSkeleton,
  bones: readonly Bone[],
  axes?: Partial<Record<Bone, IAutoMovieJointAxes>>,
  restFrames: Partial<Record<Bone, IAutoMovieRestFrame>> = {},
): IDigitRig {
  const declared = new Map(skeleton.bones.map((bone) => [bone.bone, bone]));
  const chain: IAutoMovieBone[] = bones.map((name, i) => {
    const bone = declared.get(name);
    if (!bone || (i > 0 && bone.parent !== bones[i - 1]))
      throw new Error(`A digit fit needs a connected chain at ${name}`);
    return i === 0 ? { ...bone, parent: null } : bone;
  });
  const parent = declared.get(bones[0]!)!.parent;
  const prefix = parent === null
    ? undefined
    : K.preparePoseResolution(
        skeleton,
        axes,
        restFrames,
        K.indexSkeletonTopology(skeleton),
        [parent],
        true,
      );
  const subtree: IAutoMovieSkeleton = { id: skeleton.id, bones: chain };
  const jointAxes = K.skeletonJointAxes(subtree, axes);
  const resolve = K.preparePoseResolution(
    subtree,
    axes,
    restFrames,
    K.indexSkeletonTopology(subtree),
    undefined,
    true,
  );
  return {
    jointAxes,
    restFrames,
    preparePose(pose: IAutoMoviePose) {
      let root = pose.root;
      if (parent !== null) {
        const wrist: IAutoMovieResolvedBone | undefined = prefix!(pose)[Index[parent]];
        if (!wrist) throw new Error(`A digit fit cannot resolve ${parent}`);
        root = { translation: wrist.worldPosition, rotation: wrist.worldRotation, scale: { x: 1, y: 1, z: 1 } };
      }
      // A probe replaces every digit joint. Only the soft reach calculation
      // reads the unedited articulation, including omitted neutral joints.
      return (edits: IAutoMovieJointPose[]): IAutoMovieResolvedBones =>
        resolve({ skeleton: skeleton.id, root, joints: edits.length ? edits : pose.joints });
    },
  };
}
