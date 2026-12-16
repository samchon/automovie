/** Read an immutable scalar at binding time. */
export interface IAutoMovieMotionRead {
  /** The operation to lower. */
  readonly type: "read";

  /** Authored location for this command and its diagnostics. */
  readonly source: string;

  /** Scalar input declared in this scope. */
  readonly input: string;
}
