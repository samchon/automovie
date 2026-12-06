import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { clinicalToRig } from "./clinicalToRig";

/** Prepare a rig degree reader for an optional clinical axis frame. */
export function prepareToRigAngle(
  frame: IAutoMovieAxisFrame | undefined,
): (clinical: number | null) => number | null {
  if (frame === undefined)
    return (clinical: number | null): number | null => clinical;
  return (clinical: number | null): number | null =>
    clinical === null
      ? null
      : clinicalToRig(
          clinical,
          frame.neutral,
          frame.sign,
        );
}
