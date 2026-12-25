import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/**
 * When statements that belong together lasted: those of a group, of a cycle over all its
 * passes, of a choice, or of the group that a choice took.
 */
export interface IAutoMovieStagedGroup {
  /** The group with one pass for each cycle around it. */
  readonly statement: IAutoMovieStagingAddress;

  /**
   * Its seconds.
   *
   * They run from the instant `begin` to the instant `end` that stand directly in it.
   * Where it has none, the first thing that begins in it and the last one that ends count.
   * What lasts to the end of the motion tells nothing about the end of the group.
   */
  readonly interval: IAutoMovieMotionInterval;
}
