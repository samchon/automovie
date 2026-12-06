import type { ITimedClipCandidate } from "./ITimedClipCandidate";

/**
 * One start schedule's sorted candidates and its upper-bound search, which
 * reads a sample's shared ordinal once several channels share it.
 */
export interface IClipStartSchedule<Candidate extends ITimedClipCandidate> {
  readonly ordered: readonly Candidate[];
  next: (t: number, ordinals: number[] | undefined) => number;
  shared: boolean;
}
