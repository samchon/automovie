import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { BEND_LOWER_ANKLE } from "./BEND_LOWER_ANKLE";

/**
 * Sagittal movement at full depth with the shank tilt of a strategy that bends
 * its knees, metres; a stoop moves none.
 */
export function bendLowerRetreat(
  body: IAutoMovieMotionHumanBody,
  knee: number,
  heel: number,
): number {
  const shank: number =
    (Math.min(knee / 2, BEND_LOWER_ANKLE + heel) * Math.PI) / 180;
  return (
    body.measure.thigh * Math.sin((knee * Math.PI) / 180 - shank) -
    body.measure.shank * Math.sin(shank)
  );
}
