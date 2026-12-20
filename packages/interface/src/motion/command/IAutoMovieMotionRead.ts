/** Read an immutable scalar at binding time. */
export interface IAutoMovieMotionRead {
  /** The operation to lower. */
  readonly type: "read";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Scalar input declared in this scope. */
  readonly input: string;
}
