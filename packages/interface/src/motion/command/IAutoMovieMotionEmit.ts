/** Publish an event at its bound instant. */
export interface IAutoMovieMotionEmit {
  /** The operation to lower. */
  readonly type: "emit";

  /** Authored location for this command and its diagnostics. */
  readonly source: string;

  /** Event label local to this occurrence. */
  readonly name: string;

  /** Seconds input giving the film instant. */
  readonly instant: string;
}
