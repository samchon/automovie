/** They go through each other, and no overlap of them is a violation. */
export interface IAutoMovieStagingMeetingPass {
  /** The variant. */
  readonly type: "pass";

  /**
   * Force against the motion of each through the other while they overlap,
   * newtons. Absent, none.
   *
   * @minimum 0
   */
  readonly resists?: number;
}
