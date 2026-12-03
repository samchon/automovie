import type { IAutoMovieResolveContactEvents } from "./IAutoMovieResolveContactEvents";

/** Incomplete proof for pairs that can contribute to the earliest contact. */
export interface IAutoMovieResolveContactEventsContinuousUnresolved {
  readonly success: false;
  readonly type: "unresolved";
  readonly issues: readonly IAutoMovieResolveContactEvents.IContinuousIssue[];
}
