import type {
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { shiftRange } from "./shiftRange";

/** Convert clinical limits to ordered ranges on a rig's rest frame. */
export function restRelativeConstraint(
  clinical: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame,
): IAutoMovieJointConstraint {
  return {
    flexion: shiftRange(clinical.flexion, frame.flexion),
    abduction: shiftRange(clinical.abduction, frame.abduction),
    twist: shiftRange(clinical.twist, frame.twist),
    swingDeg: clinical.swingDeg,
  };
}
