import { prepareFirstAfter } from "../keyframeSearch/prepareFirstAfter";
import type { IClipStartSchedule } from "./IClipStartSchedule";
import type { ITimedClipCandidate } from "./ITimedClipCandidate";

/** Prepare the upper-bound search over one channel's sorted start seconds. */
export function prepareClipStartSchedule<Candidate extends ITimedClipCandidate>(
  ordered: readonly Candidate[],
): IClipStartSchedule<Candidate> {
  return {
    ordered,
    next: prepareFirstAfter(
      ordered.length,
      (i: number): number => ordered[i]!.track.start,
    ),
    shared: false,
  };
}
