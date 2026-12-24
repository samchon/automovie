/**
 * The travel of a driven articulation at one instant of the action.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanDriveKey<
  Instant extends string = string,
> {
  /** The instant. */
  readonly time: Instant;

  /**
   * How far it has moved from where it rests as the action is entered: degrees
   * of a turn, counted past a full one, or metres of a slide. `rest` is back at
   * the articulation's own zero.
   */
  readonly travel: number | "rest";

  /** Whether it stops there. It passes the key without slowing when absent. */
  readonly stop?: boolean;

  /**
   * Stop at this local key on the first pass only, then pass through it.
   * Requires a repeated key and excludes stop.
   */
  readonly firstStop?: true;
}
