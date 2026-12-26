import type { IAutoMovieResolvedPart } from "@automovie/interface";

/** What of the staging and its times is the same for two looks at it. */
export interface ILookLikeness {
  /**
   * The second up to which both have the same moments and phases, and every statement on the bodies that
   * are read says the same. `Infinity` where that is so throughout.
   */
  readonly until: (reads: readonly IAutoMovieResolvedPart.IUnknown[]) => number;

  /** Seconds at which only one of both movements goes from one piece to the next. */
  readonly cuts: readonly number[];

  /** Whether the statement with a number, and each one that it names, says the same. */
  readonly says: (statement: number) => boolean;

  /** Whether every moment that the statement with a number names comes at the same second. */
  readonly times: (statement: number) => boolean;

  /** Whether the body with a number is the same. */
  readonly body: (body: number) => boolean;
}
