/**
 * A site along a prop contact that has a length: a handle, a bar, a ledge.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTouchSiteAlong {
  /** Discriminant of the share along the contact. */
  type: "along";

  /**
   * How far along the contact from its middle, as a share of its length, toward
   * the contact's own `+X`.
   *
   * @minimum -0.5
   * @maximum 0.5
   */
  along: number;
}
