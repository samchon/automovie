import {
  AutoMovieHumanoidBone,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IAutoMovieFootContactWindow,
  IAutoMovieJointAxes,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";
import type { ITimedPosition } from "./ITimedPosition";

/*
 * Use windowSampleTimes to sample motion/FK and select the admitted contact
 * bone's world position.
 *
 * Clock and rig resolution stay with their canonical owners.
 *
 * Caller reachability/rate/window admission is required before the non-null
 * resolved lookup.
 *
 * Output pairs second timestamps with borrowed resolved world-position records.
 *
 * T times pay motion/FK and one resolved-bone find, returning O(T) sample rows.
 *
 * One supplied topology is reused through all window samples.
 *
 * The caller owns sample wrappers/points; no sampling task or native rig
 * remains.
 */
export function sampleWindow(
  motion: IAutoMovieMotion,
  skeleton: IAutoMovieSkeleton,
  contact: IAutoMovieFootContactWindow,
  sampleRate: number,
  jointAxes:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
    | undefined,
  restFrames:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    | undefined,
  topology: IAutoMovieSkeletonTopology,
): Array<ITimedPosition> {
  return AutoMovieEngineMotionSampling.windowSampleTimes(contact.start, contact.end, sampleRate).map(
    (time: number): { time: number; position: IAutoMovieVector3 } => {
      const resolved: IAutoMovieResolvedBone | undefined =
        AutoMovieEngineKinematics.resolvePose(
          AutoMovieEngineMotionSampling.samplePose(motion, time),
          skeleton,
          jointAxes,
          restFrames,
          topology,
        ).find(
          (bone: IAutoMovieResolvedBone): boolean => bone.bone === contact.bone,
        );
      return { time, position: resolved!.worldPosition };
    },
  );
}
