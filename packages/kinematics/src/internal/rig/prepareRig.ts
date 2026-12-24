import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryGazeAimOperations as Gaze,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometrySkinning as Skinning,
} from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { constraintResult } from "./constraintResult";

export function prepareRig(
  input: Motion.IRig,
): ReturnType<Motion["query"]["prepareRig"]> {
  const prepared = constraintResult("$input.skeleton", () => {
    const rig = structuredClone(input);
    const { skeleton, jointAxes, restFrames } = rig;
    const topology = K.indexSkeletonTopology(skeleton);
    const resolve = K.prepareResolvePose(skeleton, jointAxes, restFrames, topology);
    const bindings = [...(rig.expressionJoints ?? []), ...(rig.visemeJoints ?? [])];
    const channels = Rig.prepareExpression(rig, Channels.HUMAN_FACE_SHAPES);
    const clamp = bindings.length || rig.clampToRom
      ? Rig.prepareClampJointToSkeleton(skeleton, K.skeletonJointAxes(skeleton, jointAxes)) : undefined;
    const add = bindings.length ? Rig.prepareAddJointMotions(skeleton, bindings, clamp) : null;
    const gaze = Rig.prepareResolveLookAt(rig.lookAt);
    const limit = rig.clampToRom ? Rig.prepareClampPose(skeleton, clamp, restFrames) : null;
    const follow = Rig.prepareResolveHelperFollow(skeleton, jointAxes, restFrames);
    const helpers = skeleton.helpers ?? [];
    const locals = Skinning.prepareHelperLocals(helpers, helpers.some((bone) => bone.segmentTwist)
      ? resolve({ skeleton: skeleton.id, root: null, joints: [] }) : undefined);

    function read(
      { pose, expression = null, visemes, voiceEffort }: Motion.IRigPose,
    ): ReturnType<Motion.IRigReader["read"]> {
      return constraintResult("$input.pose", () => {
        const { weights, joints, unmapped } = channels(expression, visemes, voiceEffort);
        const turned = gaze({ expression, pose: add ? add(pose, joints) : pose });
        Gaze.dropGazeWeights(weights, expression, turned.expression);
        const applied = follow(limit ? limit(turned.pose) : turned.pose);
        const bones = resolve(applied);
        return {
          pose: structuredClone(applied),
          expression: structuredClone(turned.expression),
          bones, helpers: structuredClone(locals(applied, bones)), weights, unmapped,
        };
      });
    }
    return { topology: structuredClone(topology), read, batch: (
      rows: readonly Motion.IRigPose[],
    ) => rows.map(read) };
  });
  if (!prepared.success) return prepared;
  // The joints whose ranges this rig reads: all, or those that the face turns.
  const { skeleton, clampToRom, expressionJoints = [], visemeJoints = [] } = input;
  const bound: ReadonlySet<string> = new Set(
    [...expressionJoints, ...visemeJoints].map(({ joint }) => joint),
  );
  const told = new AutoMovieGeometryViolationCollector();
  Rom.tellFreeJoints(
    skeleton.bones.filter(({ bone }) => clampToRom || bound.has(bone)),
    "$input.skeleton.bones",
    told,
  );
  const { warnings } = told.toValidation();
  return warnings ? { ...prepared, warnings } : prepared;
}
