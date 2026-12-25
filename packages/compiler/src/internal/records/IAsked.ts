import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

/** The input of one call. */
export interface IAsked {
  /** The input as a text or a digest. Two inputs have the same one only when they are equal. */
  readonly version: string;

  /** What the input is a version of. */
  readonly identity: string;

  /** Copy the canonical input, for a computation that will run with it. */
  readonly own: () => IAutoMovieCompilerContentKey<unknown>;

  /**
   * Caller's live input when `query.key` excluded optimization hints from the
   * canonical key. Passed on cache miss only and never retained in `record.key`.
   */
  readonly live?: IAutoMovieCompilerContentKey<unknown>;
}
