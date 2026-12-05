import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { HUMAN_VERDICT_AIRBORNE } from "./HUMAN_VERDICT_AIRBORNE";

/** Read the action family before the authored name when deciding floor support. */
export function isHumanVerdictAirborne(
  spans: readonly IAutoMovieMotionHumanVerdicts.ISegment[],
): boolean {
  return spans.some((s): boolean =>
    HUMAN_VERDICT_AIRBORNE.includes(s.motion.family ?? s.name),
  );
}
