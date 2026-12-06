import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import { prepareAdmitPreparedJointInto } from "./prepareAdmitPreparedJointInto";

/** Convert the clinical angles in the prepared basis and compose the rotation. */
export function prepareAdmitPreparedJoint(
  convention: IPreparedJointConvention,
): (
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
) => IAutoMovieQuaternion {
  const admitInto: (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void = prepareAdmitPreparedJointInto(convention);
  const scratch: Float64Array = new Float64Array(4);
  return (
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ): IAutoMovieQuaternion => {
    admitInto(scratch, 0, flexion, abduction, twist);
    return {
      x: scratch[0]!,
      y: scratch[1]!,
      z: scratch[2]!,
      w: scratch[3]!,
    };
  };
}
