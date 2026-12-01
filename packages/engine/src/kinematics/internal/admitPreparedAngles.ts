import type { IAutoMovieRestFrame } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/*
 * Prepare one joint's affine frames for the check of its clinical coordinates,
 * in flexion, abduction, twist order.
 */
export function prepareAdmitPreparedAngles(
  convention: IPreparedJointConvention,
): (
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
) => void {
  const frame: IAutoMovieRestFrame | undefined = convention.frame;
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): void => {
    AutoMovieEngineKinematics.toRigAngle(flexion, frame?.flexion);
    AutoMovieEngineKinematics.toRigAngle(abduction, frame?.abduction);
    AutoMovieEngineKinematics.toRigAngle(twist, frame?.twist);
  };
}
