import type { IClipStartFamily } from "./IClipStartFamily";
import type { ITimedClipCandidate } from "./ITimedClipCandidate";

/** The schedules of one length and first start, told apart by the start at `index`. */
export interface IClipStartSplit<Candidate extends ITimedClipCandidate> {
  readonly index: number;
  readonly choices: Map<number, IClipStartFamily<Candidate>>;
}
