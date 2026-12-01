import type {
  AutoMovieHumanoidBone,
  IAutoMovieFootLeg,
  IAutoMovieFootPlant,
  IAutoMovieKeyframe,
  IAutoMovieMotionSample,
  IAutoMoviePinStanceTargets,
  IAutoMoviePlantChain,
  IAutoMoviePlantedFeet,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
  IAutoMovieTimedGround,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import {
  indexSkeletonTopologyKinematics,
} from "../../kinematics/internal/indexSkeletonTopologyKinematics";
import type {
  prepareSkeletonPoseResolutionSkeletonPose,
} from "../../kinematics/internal/prepareSkeletonPoseResolutionSkeletonPose";
import { AutoMovieEngineHumanoidLegChains } from "../AutoMovieEngineHumanoidLegChains";
import { AutoMovieEngineMotionSampling } from "../AutoMovieEngineMotionSampling";
import {
  pinStanceTargetsMotionPlanting,
} from "./pinStanceTargetsMotionPlanting";
import {
  rekeyPlantedFeetMotionPlanting,
} from "./rekeyPlantedFeetMotionPlanting";
import { resolveBoneMap } from "./resolveBoneMap";
import { sampleStanceTimes } from "./sampleStanceTimes";
import type { AutoMovieEngineMotionPlanting } from "../AutoMovieEngineMotionPlanting";
import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";

/*
 * Sample admitted motion on a fixed clock plus any authored support boundaries.
 * Detect finite model-frame stance contacts, pin each run and fit targeted leg
 * chains under the same clinical mappings and rig ROM. Unreachable or
 * constrained pins retain the best allowed pose and may leave residual contact
 * error. Opening plants resume authoritative targets during opening stance.
 */
export function plantStanceFeetMotionPlanting(
  props: AutoMovieEngineMotionPlanting.IPlantStanceFeetProps,
): IAutoMoviePlantedFeet {
  const groundAt: (x: number, z: number) => number = AutoMovieEngineSpace.groundFunction(
    props.groundY ?? DEFAULT_GROUND_Y,
  );
  const tolerance: number = props.tolerance ?? DEFAULT_TOLERANCE;
  const legs: readonly IAutoMovieFootLeg[] = props.legs ?? DEFAULT_LEGS;
  if (tolerance < 0) throw new Error("contact tolerance must be non-negative");

  if (props.sampleRate !== undefined && props.sampleRate <= 0)
    throw new Error(`sampleRate must be > 0, but was ${props.sampleRate}`);

  const topology: IAutoMovieSkeletonTopology = indexSkeletonTopologyKinematics(
    props.skeleton,
  );
  const resolution: IAutoMoviePoseResolution = AutoMovieEngineKinematics.preparePoseResolution();
  const demand: prepareSkeletonPoseResolutionSkeletonPose.IBoneDemand | undefined =
    props.poseResolution?.prepareBones(
      new Set(
        legs.map((leg: IAutoMovieFootLeg): AutoMovieHumanoidBone => leg.foot),
      ),
    );
  const support: IAutoMovieTimedGround | undefined = props.support;
  const times: number[] = sampleStanceTimes(
    props.motion.duration,
    props.sampleRate,
    support?.boundaries,
  );
  const poses: IAutoMovieMotionSample[] = times.map(
    (time: number): IAutoMovieMotionSample =>
      AutoMovieEngineMotionSampling.sampleMotion(props.motion, time),
  );
  if (support !== undefined)
    poses.forEach((sampled: IAutoMovieMotionSample, i: number): void => {
      support.at(
        times[i]!,
        sampled.pose.root?.translation ?? { x: 0, y: 0, z: 0 },
        "root",
      );
    });
  const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>[] =
    poses.map(
      (
        sampled: IAutoMovieMotionSample,
      ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> => {
        if (demand === undefined)
          return resolveBoneMap(
            props.skeleton,
            sampled.pose,
            topology,
            props.jointAxes,
            props.restFrames,
            resolution,
          );
        return demand.map(sampled.pose, resolution);
      },
    );

  // A stance run per leg pinned to its start contact; per-frame solve targets.
  const { plants, targets }: IAutoMoviePinStanceTargets.IResult =
    pinStanceTargetsMotionPlanting({
      legs,
      resolved,
      times,
      groundAt,
      support,
      tolerance,
      openingTargets: new Map(
        (props.openingPlants ?? []).map(
          (
            plant: Pick<IAutoMovieFootPlant, "foot" | "position">,
          ): [AutoMovieHumanoidBone, IAutoMovieVector3] => [
            plant.foot,
            plant.position,
          ],
        ),
      ),
    });

  const keyframes: IAutoMovieKeyframe[] = rekeyPlantedFeetMotionPlanting({
    skeleton: props.skeleton,
    topology,
    times,
    poses,
    legs,
    targets,
    jointAxes: props.jointAxes,
    restFrames: props.restFrames,
    resolution,
    poseResolution: props.poseResolution,
  });

  return AutoMovieEngineMotionPlanting.assemblePlantedFeet(props.motion, keyframes, plants);
}

const DEFAULT_GROUND_Y: number = 0;

const DEFAULT_TOLERANCE: number = 0.02;

/*
 * The humanoid legs, named from the shared chain table so the ground-IK pass
 * and the retarget contact pass cannot disagree about which bones a leg is.
 */
const DEFAULT_LEGS: readonly IAutoMovieFootLeg[] =
  AutoMovieEngineHumanoidLegChains.map(
    (
      chain: (readonly IAutoMoviePlantChain[])[number],
    ): IAutoMovieFootLeg => ({
      foot: chain.effector,
      upper: chain.upper,
      lower: chain.lower,
    }),
  );
