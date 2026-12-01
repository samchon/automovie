import type {
  AutoMovieHumanoidBone,
  IAutoMovieFootLeg,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type {
  prepareSkeletonPoseResolutionSkeletonPose,
} from "../../kinematics/internal/prepareSkeletonPoseResolutionSkeletonPose";
import { prepareChainFitWorkspace } from "./prepareChainFitWorkspace";
import { solveChainFit } from "./solveChainFit";
import type { AutoMovieEngineMotionPlanting } from "../AutoMovieEngineMotionPlanting";

/*
 * Emit one corrected keyframe per admitted parallel time/pose/target sample
 * using the same unchanged skeleton topology as stance detection. Only targeted
 * leg chains are fitted; roots, expressions and other joints persist, while the
 * prior corrected pose ranks equally accurate bend choices.
 */
export function rekeyPlantedFeetMotionPlanting(
  props: AutoMovieEngineMotionPlanting.IRekeyPlantedFeetProps,
): IAutoMovieKeyframe[] {
  const topology: IAutoMovieSkeletonTopology = props.topology;
  const keyframes: IAutoMovieKeyframe[] = [];
  const resolution: IAutoMoviePoseResolution = props.resolution ?? AutoMovieEngineKinematics.preparePoseResolution();
  let prior: IAutoMoviePose | undefined;
  props.times.forEach((time: number, index: number): void => {
    const sampled: IAutoMovieMotionSample = props.poses[index]!;
    const pose: IAutoMoviePose = {
      skeleton: sampled.pose.skeleton,
      root: sampled.pose.root,
      joints: plantedJoints(
        props.skeleton,
        sampled.pose,
        props.legs,
        props.targets[index]!,
        topology,
        prior,
        props.jointAxes,
        props.restFrames,
        resolution,
        props.poseResolution,
      ),
    };
    keyframes.push({
      time,
      pose,
      expression: sampled.expression,
      easing: "linear",
      bezier: null,
    });
    prior = pose;
  });
  return keyframes;
}

/*
 * The frame's joints with every pinned leg re-solved onto its target: planted
 * legs get their solveChainFit articulation, everything else is
 * carried through unchanged.
 */
function plantedJoints(
  skeleton: IAutoMovieSkeleton,
  pose: IAutoMoviePose,
  legs: readonly IAutoMovieFootLeg[],
  targets: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieVector3>,
  topology: IAutoMovieSkeletonTopology,
  referencePose?: IAutoMoviePose,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  resolution?: IAutoMoviePoseResolution,
  poseResolution?: prepareSkeletonPoseResolutionSkeletonPose.IRig,
): IAutoMovieJointPose[] {
  let joints: IAutoMovieJointPose[] = pose.joints;
  for (const leg of legs) {
    const target: IAutoMovieVector3 | undefined = targets.get(leg.foot);
    if (target === undefined) continue;
    const fitted: IAutoMoviePose = solveChainFit(
      prepareChainFitWorkspace(
        {
          skeleton,
          pose: { ...pose, joints },
          chain: { effector: leg.foot, upper: leg.upper, lower: leg.lower },
          topology,
          referencePose,
          jointAxes,
          restFrames,
        },
        undefined,
        resolution,
        poseResolution,
      ),
      target,
    ).pose;
    joints = fitted.joints;
  }
  return joints;
}
