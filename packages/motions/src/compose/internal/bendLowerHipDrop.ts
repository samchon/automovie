import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { BendLowerStrategy } from "./BendLowerStrategy";
import { bendLowerHipShare } from "./bendLowerHipShare";

/*
 * Vertical movement at full depth, metres.
 */
export function bendLowerHipDrop(
  body: IAutoMovieMotionHumanBody,
  strategy: BendLowerStrategy,
): number {
  return (1 - bendLowerHipShare(body, strategy)) * body.measure.hipHeight;
}
