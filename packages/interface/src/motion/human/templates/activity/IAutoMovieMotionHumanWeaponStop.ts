/**
 * A resolved contact: the striking limb is offered as a weapon
 * (`AutoMovieMotionHumanWeapon.offer`), the performance commits the first
 * surface it meets (a guard on the line, a partner's own strike, the
 * target), and while the struck surface moves away (a head snapping back, a
 * guard driven in) the limb rides it outward, never through it, until its
 * own recoil withdraws past it. A weapon that meets nothing follows its path
 * through `at`. Only a limb effector can be offered.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWeaponStop {
  /** The variant's tag. */
  type: "stop";
}
