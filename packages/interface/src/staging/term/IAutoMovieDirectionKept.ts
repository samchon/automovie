import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/** Held at the value that the direction has at a named moment. */
export interface IAutoMovieDirectionKept {
  /** The variant. */
  readonly type: "kept";

  /**
   * When the value is read. The moment may be the begin of this statement, its
   * end or a moment inside another statement between the same two frames.
   */
  readonly at: IAutoMovieInstantReference;
}
