import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { HumanWeapon } from "./HumanWeapon";

/*
 * Fit one actual striking trajectory and read its fixed limb endpoint bones. The
 * fixed requested-name reader is the caller's, prepared once with its plan's
 * chain (`HumanWeapon.frames`), or prepared for this call alone; each pose,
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
  trajectory: HumanWeapon.Trajectory,
  seconds: number,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
  channels?: readonly AutoMovieMotionHumanChannel[],
  near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  kept?: (
    seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
  ) => void,
  prepared?: ReturnType<typeof poseBones.prepare>,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  const frames: ReturnType<typeof poseBones.prepare> =
    prepared ?? poseBones.prepare(body, requested);
  const resolution: ReturnType<typeof prepareHumanPoseResolution> =
    prepareHumanPoseResolution();
  const projector: ReturnType<typeof prepareHumanPostureProjection> =
    prepareHumanPostureProjection(body);
  function projection(): ReturnType<typeof prepareHumanPostureProjection> {
    return projector;
  }
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    resolveHumanPosture.seeded(
      body,
      trajectory(seconds, channels, resolution, projection),
      undefined,
      near ?? {},
      resolution,
      requested,
      projection(),
    );
  kept?.(solved.seeds);
  return frames(solved.pose, resolution());
}
