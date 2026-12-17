/** The travel of a driven articulation at one instant of the action. */
export interface IAutoMovieMotionHumanDriveKey<
  Instant extends string = string,
> {
  /** The instant. */
  readonly time: Instant;

  /**
   * How far it has moved from where it rests as the action is entered: degrees
   * of a turn, counted past a full one, or metres of a slide.
   */
  readonly travel: number;

  /** Whether it stops there. It passes the key without slowing when absent. */
  readonly stop?: boolean;
}
