import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryVector3,
  AutoMovieGeometryChainFitOperations as Fit,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryChainPlant as Plant,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactRig } from "./IContactRig";
import { NOOP_EPSILON } from "./NOOP_EPSILON";

/** Every turn, so that only the limb's lengths bound it. */
const FREE: IAutoMovieJointConstraint = {
  flexion: { min: -180, max: 180 },
  abduction: { min: -180, max: 180 },
  twist: { min: -180, max: 180 },
};

/**
 * Prepare one limb's fit to a foot or hand frame, and the cause of a fit that
 * misses it.
 *
 * The clip's own joints at that instant are the reference: among the swivels the
 * joints admit, the fit ranks ties by the turn from the authored joints.
 * Each frame is therefore solved on its own and still follows its neighbours.
 */
export function prepareContactFit(
  rig: IContactRig,
  chain: IAutoMoviePlantChain,
): {
  prepare: (
    pose: IAutoMoviePose,
    bones: IAutoMovieResolvedBones,
    goal: IAutoMovieRigidTransform,
  ) => (position: IAutoMovieVector3) => IAutoMoviePose;
  explain: (
    pose: IAutoMoviePose,
    bones: IAutoMovieResolvedBones,
    goal: IAutoMovieRigidTransform,
    budget: number,
  ) => "unreachable" | "range" | "solver";
} {
  function bind(skeleton: IAutoMovieSkeleton) {
    const topology = K.indexSkeletonTopology(skeleton);
    const constants = Plant.prepareChainConstants({ ...rig, skeleton, chain });
    const parent = constants?.parent;
    const place =
      constants && parent ? Plant.preparePlaceChainPlant(constants) : null;
    return (
      pose: IAutoMoviePose,
      bones: IAutoMovieResolvedBones,
      goal: IAutoMovieRigidTransform,
    ): ((position: IAutoMovieVector3) => IAutoMoviePose) => {
      const workspace = Fit.prepareChainFitWorkspace(
        {
          ...rig,
          skeleton,
          topology,
          chain,
          pose,
          referencePose: pose,
          effectorRotation: goal.rotation,
        },
        () => bones,
        undefined,
        place && parent
          ? () => place(bones[AutoMovieGeometryBoneIndex[parent]]!)
          : undefined,
      );
      const fit = Fit.prepareSolveChainFit(workspace);
      return (position: IAutoMovieVector3): IAutoMoviePose =>
        fit(position).pose;
    };
  }
  const limb = bind(rig.skeleton);
  const upperIndex: number = AutoMovieGeometryBoneIndex[chain.upper];
  const length = (name: AutoMovieHumanoidBone): number => {
    const skeletonBones = rig.skeleton.bones;
    for (let i = 0; i < skeletonBones.length; ++i)
      if (skeletonBones[i]!.bone === name)
        return AutoMovieGeometryVector3.length(skeletonBones[i]!.rest.translation);
    return 0;
  };
  const upper: number = length(chain.lower);
  const lower: number = length(chain.effector);
  return {
    prepare: limb,
    explain: (
      pose,
      bones,
      goal,
      budget,
    ): "unreachable" | "range" | "solver" => {
      const span: number = AutoMovieGeometryVector3.distance(
        bones[upperIndex]!.worldPosition,
        goal.position,
      );
      if (
        span > upper + lower + NOOP_EPSILON ||
        span < Math.abs(upper - lower) - NOOP_EPSILON
      )
        return "unreachable";
      const loose: IAutoMovieSkeleton = {
        ...rig.skeleton,
        bones: rig.skeleton.bones.map(
          (bone: IAutoMovieBone): IAutoMovieBone =>
            bone.bone === chain.upper ||
            bone.bone === chain.lower ||
            bone.bone === chain.effector
              ? { ...bone, constraint: FREE }
              : bone,
        ),
      };
      const reached: IAutoMovieResolvedBones = Fit.prepareBoneMap(
        loose,
        undefined,
        rig.jointAxes,
        rig.restFrames,
        [chain.effector],
      )(bind(loose)(pose, bones, goal)(goal.position));
      return AutoMovieGeometryVector3.distance(
        reached[AutoMovieGeometryBoneIndex[chain.effector]]!.worldPosition,
        goal.position,
      ) <= budget
        ? "range"
        : "solver";
    },
  };
}
