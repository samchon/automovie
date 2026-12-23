/**
 * A resolved weapon contact naming the weapon and struck subject at a film
 * instant in seconds. Performance contact evaluation passes these events to
 * action-plan stop callbacks.
 *
 * @todo Waits for the engine to fit cloth to curves the wearer declares and to
 *   release a body from any attachment. Then those curves, contact sites and
 *   attachments replace this type.
 */
export interface IAutoMovieMotionWeaponContact {
  /** The weapon's id within its plan. */
  weapon: string;

  /** The person it met. */
  against: string;

  /** Film second of contact. */
  time: number;
}
