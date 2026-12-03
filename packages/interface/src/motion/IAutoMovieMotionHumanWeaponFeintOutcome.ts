/**
 * A feinted strike: the delivery is shown up to `share` of its way toward
 * the target and withdrawn, no weapon is offered, and the part emits
 * `shown` at `at` instead of a contact.
 */
export interface IAutoMovieMotionHumanWeaponFeintOutcome {
  /** The variant's tag. */
  type: "feint";

  /**
   * The share of the delivery shown, in (0, 1): 0.3 for a flinch of the
   * shoulder, 0.6 for a punch drawn back halfway to the target.
   */
  share: number;
}
