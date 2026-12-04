import type { IAutoMovieAngleRange, IAutoMovieAxisFrame, IAutoMovieJointConstraint, IAutoMovieRestFrame } from "@automovie/interface";

import { clinicalToRig } from "./clinicalToRig";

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

/** Keep unframed ranges by reference and order any mirrored endpoints. */
function shiftRange(
  range: IAutoMovieAngleRange | null,
  frame: IAutoMovieAxisFrame | undefined,
): IAutoMovieAngleRange | null {
  if (range === null) return null;
  if (frame === undefined) return range;
  // r = (clinical − neutral) / sign; a sign of −1 flips the interval, so sort.
  const a: number = clinicalToRig(
    range.min,
    frame.neutral,
    frame.sign,
  );
  const b: number = clinicalToRig(
    range.max,
    frame.neutral,
    frame.sign,
  );
  return { min: Math.min(a, b), max: Math.max(a, b) };
}
