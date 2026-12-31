import type { IGraceTimingContext } from "./IGraceTimingContext";
import type { IGraceTimingDecision } from "./IGraceTimingDecision";

/**
 * Caller-supplied policy that resolves grace notes lacking explicit MusicXML
 * timing attributes (`steal-time-previous`, `steal-time-following`, `make-time`).
 *
 * Returning `null` omits the grace step while preserving surrounding notes.
 */
export type IGraceTimingPolicy = (
  context: IGraceTimingContext,
) => IGraceTimingDecision | null;
