/** An ordered observation of an external scalar source. */
export interface IAutoMovieMotionOpaque {
  /** The operation to lower. */
  readonly type: "opaque";

  /** Authored location for this command and its diagnostics. */
  readonly source: string;

  /** Name of the live reader. It executes once when reached. */
  readonly input: string;
}
