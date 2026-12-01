import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { readClinicalAxisAngle } from "./readClinicalAxisAngle";

/*
 * Whether the clamp left the asked reading as it is on every axis, to the
 * coordinate sweep's own 1e-9 degrees. A null coordinate reads as its axis's
 * clinical zero.
 */
export function clampKeepsJointReading(
  frame: IAutoMovieRestFrame | undefined,
  shown: IAutoMovieJointPose,
  raw: IAutoMovieJointPose,
): boolean {
  for (const axis of ["flexion", "abduction", "twist"] as const) {
    const held: number | null = shown[axis];
    const asked: number | null = raw[axis];
    if (
      Math.abs(
        (held === null ? readClinicalAxisAngle(frame, axis, 0) : held) -
          (asked === null ? readClinicalAxisAngle(frame, axis, 0) : asked),
      ) > 1e-9
    )
      return false;
  }
  return true;
}
