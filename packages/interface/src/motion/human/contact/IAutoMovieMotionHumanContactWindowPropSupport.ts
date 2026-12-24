/**
 * A prop subject, or one of its named points, bearing the contact.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactWindowPropSupport {
  /** Support discriminant: ground, prop or another person. */
  kind: "prop";
  /**
   * Whether the prop follows this grip. At most one grip carries a prop at an
   * instant; a second hand on it states `false`. `true` when absent.
   */
  carries?: boolean;
  /**
   * The action's prepared pose reads no live prop or performer frame over
   * this rigid grip window. The performance can attach the prop directly to
   * the displayed hand when the placed span introduces no live dependency.
   */
  followDisplayedHand?: true;
  /** Scene subject id of the supporting prop. */
  subject: string;
  /**
   * The prop's named point whose frame bears the contact, for a contact on a
   * moving part (a pedal on its crank, a tread's plate); the whole prop's
   * frame when absent.
   */
  point?: string;
  /** The bearing affordance when `point` names a distinct staged placement. */
  affordance?: string;
  /** A soft grip binds this physical particle rather than the nearest one. */
  materialParticle?: number;
}
