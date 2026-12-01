import {
  IAutoMovieAngleRange,
  type IAutoMovieAxisFrame,
  IAutoMovieJointConstraint,
  type IAutoMovieRestFrame,
} from "@automovie/interface";

import { axisFrameConversion } from "./axisFrameConversion";

/*
 * Convert clinical degree interval endpoints by (clinical - neutral) / sign and
 * reorder mirrored bounds. Null axes remain immobile and absent frames retain
 * range identity. swingDeg is carried as the existing rest-deviation policy;
 * arbitrary neutral shifts do not prove clinical swing-metric invariance.
 */
export function restRelativeConstraintKinematics(
  clinical: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame,
): IAutoMovieJointConstraint {
  return {
    flexion: shift(clinical.flexion, frame.flexion),
    abduction: shift(clinical.abduction, frame.abduction),
    twist: shift(clinical.twist, frame.twist),
    swingDeg: clinical.swingDeg,
  };
}

function shift(
  range: IAutoMovieAngleRange | null,
  frame: IAutoMovieAxisFrame | undefined,
): IAutoMovieAngleRange | null {
  if (range === null) return null;
  if (frame === undefined) return range;
  // r = (clinical − neutral) / sign; a sign of −1 flips the interval, so sort.
  const a: number = axisFrameConversion.clinicalToRig(
    range.min,
    frame.neutral,
    frame.sign,
  );
  const b: number = axisFrameConversion.clinicalToRig(
    range.max,
    frame.neutral,
    frame.sign,
  );
  return { min: Math.min(a, b), max: Math.max(a, b) };
}
