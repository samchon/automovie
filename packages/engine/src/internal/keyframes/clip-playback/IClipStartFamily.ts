import type { IClipStartSchedule } from "./IClipStartSchedule";
import type { IClipStartSplit } from "./IClipStartSplit";
import type { ITimedClipCandidate } from "./ITimedClipCandidate";

/** A schedule, or a split on the start that tells schedules apart. */
export type IClipStartFamily<Candidate extends ITimedClipCandidate> =
  | IClipStartSchedule<Candidate>
  | IClipStartSplit<Candidate>;
