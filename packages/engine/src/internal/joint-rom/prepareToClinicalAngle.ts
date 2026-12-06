import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { rigToClinical } from "./rigToClinical";

/** Prepare a degree reader for an optional clinical axis frame. */
export function prepareToClinicalAngle(
  frame: IAutoMovieAxisFrame | undefined,
): (rig: number | null) => number | null {
  if (frame === undefined) return (rig: number | null): number | null => rig;
  return (rig: number | null): number | null =>
    rig === null
      ? null
      : rigToClinical(rig, frame.sign, frame.neutral);
}
