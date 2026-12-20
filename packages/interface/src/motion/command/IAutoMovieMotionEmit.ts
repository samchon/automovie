/** Publish an event at its bound instant. */
export interface IAutoMovieMotionEmit {
  /** The operation to lower. */
  readonly type: "emit";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Event label local to this occurrence. */
  readonly name: string;

  /** Seconds input giving the film instant. */
  readonly instant: string;
}
