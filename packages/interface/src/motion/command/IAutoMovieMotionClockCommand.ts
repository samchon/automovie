/** Project a strictly increasing sequence of local instants into film time. */
export interface IAutoMovieMotionClockCommand {
  /** Prepare a non-looping clock with exact paired anchors. */
  readonly type: "clock";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /**
   * Names of local seconds inputs, including both endpoints.
   *
   * @minItems 2
   * @uniqueItems
   */
  readonly cuts: readonly string[];

  /** Name of the forward placement input. */
  readonly placement: string;
}
