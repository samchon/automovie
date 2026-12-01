import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { HumanWeaponTrajectory } from "./HumanWeaponTrajectory";

/*
 * Fit one actual striking trajectory and read its fixed limb endpoint bones. The
 * fixed requested-name reader is the caller's, prepared once with its plan's
 * chain (`humanWeaponFrames`), or prepared for this call alone; each pose,
 * trajectory evaluation, genuine unchanged-table ROM loan and exact FK workspace
 * belongs to this call.
 * Parameter body: The unchanged canonical body, reusable across actors only as rig
 * metadata.
 * Parameter trajectory: The actual current action's free trajectory.
 * Parameter seconds: Its exact film second under the consumer's current context.
 * Parameter requested: One of HumanWeapon's four private immutable limb output
 * sets.
 * Parameter channels: Optional proven observational trajectory demand, omitted for
 * arms.
 * Parameter near: Each limb's fit of a neighbouring second of the same trajectory to
 * continue (`HumanWeaponTable`); absent, every limb is solved cold. A
 * continued resolve fits every limb, as the resolver's own rule for a
 * continuation asks.
 * Parameter kept: Receives the seeds this second's fits were chosen at, for the
 * next second's continuation.
 * Parameter prepared: The requested set's endpoint reader the plan prepared for its
 * chain; prepared here when absent.
 * Returns: Fresh actual endpoint bone frames at this invocation's pose.
 */
export function HumanWeaponBones(
  body: IAutoMovieMotionHumanBody,
  trajectory: HumanWeaponTrajectory,
  seconds: number,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
  channels?: readonly AutoMovieMotionHumanChannel[],
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  kept?: (
    seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
  ) => void,
  prepared?: IHumanPoseBones,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  const frames: IHumanPoseBones =
    prepared ?? preparePoseBones(body, requested);
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projector: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  function projection(): IAutoMovieMotionHumanPosture.Projection {
    return projector;
  }
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    resolveHumanPosture(body, trajectory(seconds, channels, resolution, projection), undefined, near ?? {}, resolution, requested);
  kept?.(solved.seeds);
  return frames(solved.pose, resolution());
}
