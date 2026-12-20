import { AutoMovieGeometryChainPlant, AutoMovieGeometryChainFitOperations as Fit } from "@automovie/geometry";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryKinematicsOperations,
} from "@automovie/geometry";
import {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  type IAutoMovieFitChainToTargetProps,
  type IAutoMovieFootLeg,
  type IAutoMovieJointAxes,
  type IAutoMovieJointPose,
  type IAutoMoviePlantChain,
  type IAutoMoviePose,
  type IAutoMoviePreparedChainPlant,
  type IAutoMovieRestFrame,
  type IAutoMovieSkeleton,
  type IAutoMovieSkeletonPoseResolution,
  type IAutoMovieSkeletonTopology,
} from "@automovie/interface";


import type { IPlantedLeg } from "./IPlantedLeg";

const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;

/**
 * Prepare a rig's legs, which read a frame's joints with every pinned leg
 * re-solved onto its target: planted legs get their chain fit's articulation,
 * everything else is carried through unchanged.
 */
export function preparePlantedJoints(
  skeleton: IAutoMovieSkeleton,
  legs: readonly IAutoMovieFootLeg[],
  topology: IAutoMovieSkeletonTopology,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): (
  pose: IAutoMoviePose,
  targets: readonly (IAutoMovieVector3 | undefined)[],
  referencePose?: IAutoMoviePose,
) => IAutoMovieJointPose[] {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    poseResolution?.jointAxes ??
    skeletonJointAxes(skeleton, jointAxes);
  const chains: readonly IPlantedLeg[] = legs.map(
    (leg: IAutoMovieFootLeg): IPlantedLeg => {
      const chain: IAutoMoviePlantChain = {
        effector: leg.foot,
        upper: leg.upper,
        lower: leg.lower,
      };
      const source: Pick<
        IAutoMovieFitChainToTargetProps,
        "skeleton" | "chain" | "topology" | "jointAxes" | "restFrames"
      > = { skeleton, chain, topology, jointAxes: axes, restFrames };
      const place: (pose: IAutoMoviePose) => IAutoMoviePreparedChainPlant | null =
        AutoMovieGeometryChainPlant.prepareChainPlant(source, poseResolution);
      const fixed: AutoMovieGeometryChainPlant.IChainConstants | null =
        AutoMovieGeometryChainPlant.prepareChainConstants(source);
      return {
        index: AutoMovieGeometryBoneIndex[leg.foot],
        chain,
        place: (pose: IAutoMoviePose): IAutoMoviePreparedChainPlant | null => {
          const posed: IAutoMoviePreparedChainPlant | null = place(pose);
          return posed === null || fixed === null
            ? posed
            : { ...posed, rig: fixed.rig };
        },
      };
    },
  );
  return (
    pose: IAutoMoviePose,
    targets: readonly (IAutoMovieVector3 | undefined)[],
    referencePose?: IAutoMoviePose,
  ): IAutoMovieJointPose[] => {
    let joints: IAutoMovieJointPose[] = pose.joints;
    for (const { index, chain, place } of chains) {
      const target: IAutoMovieVector3 | undefined = targets[index];
      if (target === undefined) continue;
      const source: IAutoMoviePose = { ...pose, joints };
      const fitted: IAutoMoviePose = Fit.prepareSolveChainFit(
        Fit.prepareChainFitWorkspace(
          {
            skeleton,
            pose: source,
            chain,
            topology,
            referencePose,
            jointAxes: axes,
            restFrames,
          },
          undefined,
          poseResolution,
          (): IAutoMoviePreparedChainPlant | null => place(source),
        ),
      )(target).pose;
      joints = fitted.joints;
    }
    return joints;
  };
}
