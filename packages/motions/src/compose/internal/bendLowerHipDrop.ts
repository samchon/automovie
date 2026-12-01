import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { bendLowerHipShare } from "./bendLowerHipShare";

/*
 * Vertical movement at full depth, metres.
 */
export function bendLowerHipDrop(
  body: IAutoMovieMotionHumanBody,
  knee: number,
  heel: number,
): number {
  return (1 - bendLowerHipShare(body, knee, heel)) * body.measure.hipHeight;
}
