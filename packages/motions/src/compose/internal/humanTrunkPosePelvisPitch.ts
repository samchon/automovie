import { HUMAN_TRUNK_POSE_RHYTHM } from "./HUMAN_TRUNK_POSE_RHYTHM";

/*
 * The pelvis's share of a trunk inclination, in degrees.
 */
export function humanTrunkPosePelvisPitch(
  inclination: number,
  pelvisLimit: number = Infinity,
): number {
  return inclination <= 0
    ? inclination
    : Math.max(0, Math.min(HUMAN_TRUNK_POSE_RHYTHM.pelvis * inclination, pelvisLimit));
}
