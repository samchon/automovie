import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IOpenSet } from "./IOpenSet";

/** Violations that one correction mends, while it is not yet known which others join. */
export interface ISpanDraft {
  /** Places of its violations in their list, rising. */
  readonly findings: readonly number[];

  /** Seconds from the first to the last of them. */
  readonly violated: IAutoMovieMotionInterval;

  /** Seconds with the growth and the fading. */
  readonly interval: IAutoMovieMotionInterval;

  /** What may move and what has to hold. */
  readonly open: IOpenSet;
}
