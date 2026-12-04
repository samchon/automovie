import type { IAutoMovieRestFrame } from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";

/** Apply the affine frames in flexion, abduction and twist order. */
export function prepareAdmitPreparedAngles(
  convention: IPreparedJointConvention,
): (
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
) => void {
  const frame: IAutoMovieRestFrame | undefined = convention.frame;
  const rigFlexion: (clinical: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToRigAngle(frame?.flexion);
  const rigAbduction: (clinical: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToRigAngle(frame?.abduction);
  const rigTwist: (clinical: number | null) => number | null =
    AutoMovieEngineKinematics.prepareToRigAngle(frame?.twist);
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): void => {
    rigFlexion(flexion);
    rigAbduction(abduction);
    rigTwist(twist);
  };
}
