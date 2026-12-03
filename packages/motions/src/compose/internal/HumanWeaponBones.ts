import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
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
 * Parameter requested: One of HumanWeapon's four private immutable limb output
 * sets.
 * Parameter channels: Optional proven observational trajectory demand, omitted for
 * arms.
 * Parameter frames: The requested set's endpoint reader the plan prepared for its
 * chain; prepared here when absent.
 * Returns: The reader, at an exact film time under the consumer's current context
 * and each limb's fit of a neighbouring time of the same trajectory to continue
 * (`HumanWeaponTable`), of fresh actual endpoint bone frames and the seeds the
 * fits were chosen at, for the next time's continuation. Without a neighbour,
 * every limb is solved cold. A continued resolve fits every limb, as the
 * resolver's own rule for a continuation asks.
 */
export function prepareHumanWeaponBones(
  body: IAutoMovieMotionHumanBody,
  trajectory: HumanWeaponTrajectory,
  requested: readonly AutoMovieHumanoidBone[],
  channels?: readonly AutoMovieMotionHumanChannel[],
  frames: IHumanPoseBones = preparePoseBones(body, requested),
): (
  t: number,
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
) => IHumanWeaponBonesRead {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const projector: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const projection: () => IAutoMovieMotionHumanPosture.Projection =
    (): IAutoMovieMotionHumanPosture.Projection => projector;
  return (
    t: number,
    near: IAutoMovieMotionHumanResolveHumanPosture.INear = {},
  ): IHumanWeaponBonesRead => {
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolve(trajectory(t, channels, projection), { near });
    return { bones: frames(solved.pose), seeds: solved.seeds };
  };
}

/*
 * A limb's endpoint bones at a film time.
 */
export interface IHumanWeaponBonesRead {
  /*
   * The endpoint bone frames.
   */
  bones: IAutoMovieResolvedBones;

  /*
   * The seeds the fits were chosen at.
   */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
}
