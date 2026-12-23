/**
 * A choreographed contact: the effector reaches the target at `at` as
 * authored, and no weapon is offered. Use it when the outcome is the
 * author's, such as a stage slap, a pulled punch or a cut that stops at a
 * parry the choreography places.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWeaponLand {
  /** The variant's tag. */
  type: "land";
}
