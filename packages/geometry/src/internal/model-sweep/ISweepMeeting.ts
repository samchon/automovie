import type { ISweepPair } from "./ISweepPair";

/** The first contact of a set of pairs. */
export interface ISweepMeeting {
  readonly phase: number;
  readonly pair: ISweepPair;
  /** Phase within which a further contact counts as the same moment. */
  readonly slack: number;
  /** Whether the pair touches, or its distance could not be decided there. */
  readonly certain: boolean;
}
