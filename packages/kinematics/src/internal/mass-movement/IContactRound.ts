import type { IRollingPair } from "../surface-rolling/IRollingPair";

/** A contact in which a round side touches a flat one at a point or along a line. */
export interface IContactRound {
  /** Both sides. */
  readonly pair: IRollingPair;

  /** Whether the round one is the side that is borne. */
  readonly borne: boolean;
}
