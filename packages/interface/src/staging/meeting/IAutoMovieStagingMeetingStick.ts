/**
 * They stay together where they first touch, as something thrown that clings.
 *
 * It needs no place that anybody knows beforehand. Where the place or the moment is
 * known, a relation states it.
 */
export interface IAutoMovieStagingMeetingStick {
  /** The variant. */
  readonly type: "stick";

  /**
   * Pull at which they part again, newtons. Absent, they never do.
   *
   * @exclusiveMinimum 0
   */
  readonly breaks?: number;
}
