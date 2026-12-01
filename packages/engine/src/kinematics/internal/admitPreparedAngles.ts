import { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/*
 * Check one joint's clinical coordinates against its affine frames, in flexion,
 * abduction, twist order.
 */
export function admitPreparedAngles(
  convention: IPreparedJointConvention,
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
): void {
  AutoMovieEngineKinematics.toRigAngle(flexion, convention.frame?.flexion);
  AutoMovieEngineKinematics.toRigAngle(abduction, convention.frame?.abduction);
  AutoMovieEngineKinematics.toRigAngle(twist, convention.frame?.twist);
}
