import {
  AutoMovieGeometryGazeAimOperations as Gaze,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometrySkinning as Skinning,
} from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { constraintResult } from "./constraintResult";

export function prepareRig(input: Motion.IRig): ReturnType<Motion["prepareRig"]> {
  return constraintResult("$input.skeleton", () => {
    const rig = structuredClone(input);
    const { skeleton, jointAxes, restFrames } = rig;
    const topology = K.indexSkeletonTopology(skeleton);
    const resolve = K.prepareResolvePose(skeleton, jointAxes, restFrames, topology);
    const bindings = [...(rig.expressionJoints ?? []), ...(rig.visemeJoints ?? [])];
    const channels = Rig.prepareExpression(rig);
    const clamp = bindings.length || rig.clampToRom
      ? Rig.prepareClampJointToSkeleton(skeleton, K.skeletonJointAxes(skeleton, jointAxes)) : undefined;
    const add = bindings.length ? Rig.prepareAddJointMotions(skeleton, bindings, clamp) : null;
    const gaze = Rig.prepareResolveLookAt(rig.lookAt);
    const limit = rig.clampToRom ? Rig.prepareClampPose(skeleton, clamp) : null;
    const follow = Rig.prepareResolveHelperFollow(skeleton, jointAxes, restFrames);
    const helpers = skeleton.helpers ?? [];
    const locals = Skinning.prepareHelperLocals(helpers, helpers.some((bone) => bone.segmentTwist)
      ? resolve({ skeleton: skeleton.id, root: null, joints: [] }) : undefined);

    function read({ pose, expression = null, visemes }: Motion.IRigPose): ReturnType<Motion.IRigReader["read"]> {
      return constraintResult("$input.pose", () => {
        const { weights, joints } = channels(expression, visemes);
        const turned = gaze({ expression, pose: add ? add(pose, joints) : pose });
        if (expression && expression !== turned.expression) {
          for (const channel of Gaze.GAZE_CHANNELS) weights.delete(channel);
          if (turned.expression?.preset !== expression.preset) weights.delete(expression.preset);
        }
        const applied = follow(limit ? limit(turned.pose) : turned.pose);
        const bones = resolve(applied);
        return {
          pose: structuredClone(applied),
          expression: structuredClone(turned.expression),
          bones, helpers: structuredClone(locals(applied, bones)), weights,
        };
      });
    }
    return { topology: structuredClone(topology), read, batch: (rows: readonly Motion.IRigPose[]) => rows.map(read) };
  });
}
