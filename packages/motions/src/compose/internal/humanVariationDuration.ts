import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { humanVariationDrawScalar } from "./AutoMovieMotionHumanVariationDraw";
import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";

/*
 * A phase's duration with its offset.
 *
 * The offset is in seconds with spread `SPREADS.duration`. Its bound is half
 * the duration, so a phase is never shorter than 0.5 or longer than 1.5 of
 * its length and a clock built from varied phases keeps its instants in
 * order. A span physics fixes is not passed through.
 * Parameter source: The action's variation; absent, the duration itself is
 * returned.
 * Parameter key: The slot key.
 * Parameter seconds: The phase's duration, seconds.
 * Returns: The varied duration, seconds.
 */
export function humanVariationDuration(
  source: IAutoMovieMotionHumanVariation.ISource | undefined,
  key: string,
  seconds: number,
): number {
  if (source === undefined) return seconds;
  return (
    seconds +
    humanVariationDrawScalar(
      source,
      key,
      "timing",
      HUMAN_VARIATION_SPREADS.duration,
      1,
      0.5 * seconds,
    )
  );
}
