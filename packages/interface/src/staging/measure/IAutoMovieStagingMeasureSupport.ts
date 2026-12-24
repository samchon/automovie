/**
 * Metres of reserve before some bodies tip over all their present contacts,
 * negative by what is missing.
 *
 * It counts weight, acceleration, turning, friction and the motion of what
 * bears them. Contacts on any planes count. Without a contact it is undecided.
 */
export interface IAutoMovieStagingMeasureSupport {
  /** The variant. */
  readonly type: "support";

  /**
   * Bodies that stand or hang together.
   *
   * @minItems 1
   */
  readonly bodies: readonly string[];
}
