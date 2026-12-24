import type { IAutoMovieResolvedPieces, IAutoMovieResolvedSpan } from "@automovie/interface";

import type { IHalved } from "./IHalved";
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

  /** Times between its seconds that were halved, with what was missed in them. */
  readonly halved: readonly IHalved[];

  /**
   * The corrections of the other spans on which its seconds were solved, or `null` before the
   * first solve. While they are the same, every solved second stands.
   */
  readonly under: readonly IAutoMovieResolvedPieces[] | null;
}
