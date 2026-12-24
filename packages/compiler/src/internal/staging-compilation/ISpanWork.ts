import type { IAutoMovieResolvedPieces, IAutoMovieResolvedSpan } from "@automovie/interface";

import type { ISolvedKnot } from "./ISolvedKnot";

/** A span that is being corrected. */
export interface ISpanWork {
  /** What is corrected. Its seconds are solved near the movement itself. */
  readonly span: IAutoMovieResolvedSpan;

  /**
   * Seconds between those, rising, that a check has asked for. They are solved near the
   * movement with the correction that the others give.
   */
  readonly between: readonly number[];

  /** What was solved, in order of time. */
  readonly knots: readonly ISolvedKnot[];

  /** The differences that came of it. */
  readonly corrections: readonly IAutoMovieResolvedPieces[];
}
