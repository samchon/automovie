import { AutoMovieEngineRigAngle } from "../../rom/internal/AutoMovieEngineRigAngle";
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
  AutoMovieEngineRigAngle.toRigAngle(flexion, convention.frame?.flexion);
  AutoMovieEngineRigAngle.toRigAngle(abduction, convention.frame?.abduction);
  AutoMovieEngineRigAngle.toRigAngle(twist, convention.frame?.twist);
}
