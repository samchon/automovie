/**
 * Contracts of `MotionTrajectoryPartition`: an integrated state's error
 * partition.
 */
export namespace IAutoMovieMotionTrajectoryPartition {
  /**
   * The time intervals one shooting operation's trials share, all times in
   * seconds.
   *
   * Contains only numerical time boundaries of one finite forward integration
   * interval, never physical state or admission verdicts. The operation makes
   * it and passes it to every trial; the adaptive stepper alone extends and
   * bisects it.
   */
  export interface IPartition {
    /** The first second. */
    readonly t0: number;

    /** The last second, after `t0`. */
    readonly t1: number;

    /** The intervals so far, by ascending start. */
    readonly leaves: ILeaf[];
  }

  /** One interval. */
  export interface ILeaf {
    /** Its start. */
    start: number;

    /** Its exact end. */
    end: number;
  }
}
