import type { IQuadrupedTimedCuesCue } from "./IQuadrupedTimedCuesCue";

/**
 * A cue at its plan distances.
 */
export interface IQuadrupedTimedCuesCut {
  /**
   * Distance where it begins, metres.
   */
  from: number;
  /**
   * Distance where it ends, metres.
   */
  to: number;
  /**
   * The cue.
   */
  cue: IQuadrupedTimedCuesCue;
}
