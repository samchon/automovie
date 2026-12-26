import type { ICycleShift } from "./ICycleShift";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";

/** One occurrence of a cycle with its passes. */
export interface IReadingCycle {
  /** The cycle itself. */
  readonly entry: IReadingEntry;

  /** The scope of each pass. */
  readonly passes: IReadingScope[];

  /**
   * Numbers of the moments at which the passes 1 and later begin. The first one begins at
   * the moment that the cycle names. A last one closes the pass into which a member with a
   * phase runs. A cycle without a pass has none.
   */
  readonly begins: readonly number[];

  /** Greatest share of a period by which a member runs later than its pass. */
  readonly phase: number;

  /** Its step from one pass to the next, `null` for none. Absent until it is read. */
  shift?: ICycleShift | null;
}
