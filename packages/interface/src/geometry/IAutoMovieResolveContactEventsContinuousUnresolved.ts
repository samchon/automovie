import type { IAutoMovieResolveContactEvents } from "./IAutoMovieResolveContactEvents";

/** Incomplete proof for pairs that can contribute to the earliest contact. */
export interface IAutoMovieResolveContactEventsContinuousUnresolved {
  /** Marks an incomplete proof. */
  readonly success: false;

  /** Discriminates unresolved pairs. */
  readonly type: "unresolved";

  /** The unproved pairs, ordered by window start then pair index. */
  readonly issues: readonly IAutoMovieResolveContactEvents.IContinuousIssue[];
}
