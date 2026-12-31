import type { IAutoMovieFormationMotion } from "@automovie/interface";

import type { IHeldFormationPass } from "./IHeldFormationPass";
import { prepareFormationCueRatio } from "./prepareFormationCueRatio";

/**
 * Bound the share of its whole change that a cue makes in one pass. Every easing
 * only rises, so the ratios at the two ends tell the way between them.
 */
export function boundFormationCueShare(
  cue: Pick<IAutoMovieFormationMotion, "start" | "end" | "easing">,
  { from, to }: IHeldFormationPass,
): number {
  if (from === null && to === null) return 1 + ROUNDING;
  const ratio: (t: number) => number = prepareFormationCueRatio(cue);
  return (to === null ? 1 : ratio(to)) - (from === null ? 0 : ratio(from)) + ROUNDING;
}

/** Covers the rounding of two ratios and their difference. That of a blended value grows with its size and is left to the caller. */
const ROUNDING: number = 16 * Number.EPSILON;
