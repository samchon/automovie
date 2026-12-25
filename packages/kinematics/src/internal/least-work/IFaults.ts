import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IFault } from "./IFault";

/** The answer to one requirement over a time. */
export interface IFaults {
  /** Where it does not hold, in order of time. */
  readonly faults: readonly IFault[];

  /**
   * Times in which another requirement names the miss already, in order. There this one is
   * neither met nor missed. Absent, none.
   */
  readonly elsewhere?: readonly IAutoMovieMotionInterval[];

  /** What is missing to tell whether it holds elsewhere, or `null` when it does. */
  readonly missing: string | null;

  /** Whether it was read at single seconds. Absent, the answer is exact over all of the time. */
  readonly sampled?: boolean;
}
