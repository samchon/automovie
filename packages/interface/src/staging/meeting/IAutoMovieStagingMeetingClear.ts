/** They keep a distance. A smaller one is a violation. */
export interface IAutoMovieStagingMeetingClear {
  /** The variant. */
  readonly type: "clear";

  /**
   * Metres between both surfaces. Absent, the shared one.
   *
   * @minimum 0
   */
  readonly margin?: number;
}
