import type { IScoreClock } from "./IScoreClock";

/** A place of the wrist in a passage, over the sites that are played together. */
export interface IScoreStation {
  /** Seconds of the score from which and until which the wrist stands there. */
  readonly from: number;
  readonly to: number;
  readonly keys: readonly IScoreClock.IContact[];
  /** Metres that the hand is lifted off the sites. */
  readonly lift: number;
  /** Whether the hand goes through without stopping, as in a strum. */
  readonly through: boolean;
}
