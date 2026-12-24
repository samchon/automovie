import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometrySkinning as Skinning,
} from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { constraintResult } from "./constraintResult";

/** Prepare a reader that gives the frames of every bone and helper of a skeleton in a pose. */
export function prepareRig(
  input: Motion.IRig,
): ReturnType<Motion["query"]["prepareRig"]> {
  return constraintResult("$input.skeleton", () => {
    const { skeleton, jointAxes, restFrames } = structuredClone(input);
    const topology = K.indexSkeletonTopology(skeleton);
    const resolve = K.prepareResolvePose(skeleton, jointAxes, restFrames, topology);
    const follow = Rig.prepareResolveHelperFollow(skeleton, jointAxes, restFrames);
    const helpers = skeleton.helpers ?? [];
    const locals = Skinning.prepareHelperLocals(helpers, helpers.some((bone) => bone.segmentTwist)
      ? resolve({ skeleton: skeleton.id, root: null, joints: [] }) : undefined);

    const read = ({ pose }: Motion.IRigPose): ReturnType<Motion.IRigReader["read"]> =>
      constraintResult("$input.pose", () => {
        const applied = follow(pose);
        const bones = resolve(applied);
        return { pose: structuredClone(applied), bones, helpers: structuredClone(locals(applied, bones)) };
      });
    return { topology: structuredClone(topology), read, batch: (rows: readonly Motion.IRigPose[]) => rows.map(read) };
  });
}
