/**
 * The site within a radius nearest the touching arm's shoulder (reach rule).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTouchSiteReach {
  /** Discriminant of the reach rule. */
  type: "reach";

  /** The radius the rule chooses within, metres. */
  within: number;
}
