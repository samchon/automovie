/** A second of the staging's clock, as music, speech or the author gives it. */
export interface IAutoMovieStagingInstantSecond {
  /** The variant. */
  readonly type: "second";

  /**
   * Seconds from the begin of the staging.
   *
   * @minimum 0
   */
  readonly second: number;
}
