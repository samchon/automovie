import { AutoMovieGeometryBoneIndex, AutoMovieGeometrySpace } from "@automovie/geometry";
import {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  type IAutoMovieFootLeg,
  type IAutoMovieKeyframe,
  type IAutoMovieMotion,
  type IAutoMovieMotionSample,
  type IAutoMoviePinStanceTargets,
  type IAutoMoviePlantedFeet,
  type IAutoMoviePose,
  type IAutoMovieResolvedBones,
  type IAutoMovieSkeletonPoseResolution,
  type IAutoMovieSkeletonTopology,
  type IAutoMovieTimedGround,
} from "@automovie/interface";

import type { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";

import { prepareSampleMotion } from "../keyframes/motion-sampling/prepareSampleMotion";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareBoneMap } from "../motion-retargeting/prepareBoneMap";
import { sampleStanceTimes } from "../motion-stance/sampleStanceTimes";
import { DEFAULT_GROUND_Y } from "./DEFAULT_GROUND_Y";
import { DEFAULT_LEGS } from "./DEFAULT_LEGS";
import { DEFAULT_STANCE_TOLERANCE } from "./DEFAULT_STANCE_TOLERANCE";
import { plantingAssemblePlantedFeet } from "./plantingAssemblePlantedFeet";
import { plantingPrepareRekeyPlantedFeet } from "./plantingPrepareRekeyPlantedFeet";
import { preparePinLegs } from "./preparePinLegs";

/**
 * Prepare a rig's planting on its ground, which samples an admitted motion on a
 * fixed clock plus any authored support boundaries. Detect finite model-frame stance contacts, pin each run and fit targeted leg
 * chains under the same clinical mappings and rig ROM. Unreachable or
 * constrained pins retain the best allowed pose and may leave residual contact
 * error. Opening plants resume authoritative targets during opening stance.
 */
export function plantingPreparePlantStanceFeet(
  props: Omit<AutoMovieCoreMotionPlanting.IPlantStanceFeetProps, "motion" | "openingPlants">,
): (
  motion: IAutoMovieMotion,
  openingPlants?: AutoMovieCoreMotionPlanting.IPlantStanceFeetProps["openingPlants"],
) => IAutoMoviePlantedFeet {
  const groundAt: (x: number, z: number) => number =
    AutoMovieGeometrySpace.groundFunction(props.groundY ?? DEFAULT_GROUND_Y);
  const tolerance: number = props.tolerance ?? DEFAULT_STANCE_TOLERANCE;
  const legs: readonly IAutoMovieFootLeg[] = props.legs ?? DEFAULT_LEGS;
  if (tolerance < 0) throw new Error("contact tolerance must be non-negative");

  if (props.sampleRate !== undefined && props.sampleRate <= 0)
    throw new Error(`sampleRate must be > 0, but was ${props.sampleRate}`);

  const topology: IAutoMovieSkeletonTopology =
    indexSkeletonTopology(props.skeleton);
  const requested: AutoMovieHumanoidBone[] = legs.map(
    (leg: IAutoMovieFootLeg): AutoMovieHumanoidBone => leg.foot,
  );
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand | undefined =
    props.poseResolution?.prepareBones(requested);
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    demand === undefined
      ? prepareBoneMap(
          props.skeleton,
          topology,
          props.jointAxes,
          props.restFrames,
          requested,
        )
      : (pose: IAutoMoviePose): IAutoMovieResolvedBones => demand.map(pose);
  const rekey: ReturnType<typeof plantingPrepareRekeyPlantedFeet> =
    plantingPrepareRekeyPlantedFeet({
      skeleton: props.skeleton,
      topology,
      legs,
      jointAxes: props.jointAxes,
      restFrames: props.restFrames,
      poseResolution: props.poseResolution,
    });
  const support: IAutoMovieTimedGround | undefined = props.support;
  const pin: (times: readonly number[]) => AutoMovieCoreMotionPlanting.PinStance = preparePinLegs(
    {
      legs,
      groundAt,
      support,
      tolerance,
    },
  );
  const { sampleRate } = props;
  return (
    motion: IAutoMovieMotion,
    openingPlants?: AutoMovieCoreMotionPlanting.IPlantStanceFeetProps["openingPlants"],
  ): IAutoMoviePlantedFeet => {
    const times: number[] = sampleStanceTimes(
      motion.duration,
      sampleRate,
      support?.boundaries,
    );
    const pinOnClock: AutoMovieCoreMotionPlanting.PinStance = pin(times);
    const sample: (t: number) => IAutoMovieMotionSample =
      prepareSampleMotion(motion);
    const poses: IAutoMovieMotionSample[] = times.map(
      (t: number): IAutoMovieMotionSample => sample(t),
    );
    if (support !== undefined)
      poses.forEach((sampled: IAutoMovieMotionSample, i: number): void => {
        support.at(
          times[i]!,
          sampled.pose.root?.translation ?? { x: 0, y: 0, z: 0 },
          "root",
        );
      });
    const resolved: IAutoMovieResolvedBones[] =
      poses.map(
        (
          sampled: IAutoMovieMotionSample,
        ): IAutoMovieResolvedBones => resolve(sampled.pose),
      );

    const openingTargets: (IAutoMovieVector3 | undefined)[] = [];
    for (const plant of openingPlants ?? [])
      openingTargets[AutoMovieGeometryBoneIndex[plant.foot]] = plant.position;

    // A stance run per leg pinned to its start contact; per-frame solve targets.
    const { plants, targets }: IAutoMoviePinStanceTargets.IResult =
      pinOnClock(resolved, openingTargets);

    const keyframes: IAutoMovieKeyframe[] = rekey({ times, poses, targets });

    return plantingAssemblePlantedFeet(motion, keyframes, plants);
  };
}
