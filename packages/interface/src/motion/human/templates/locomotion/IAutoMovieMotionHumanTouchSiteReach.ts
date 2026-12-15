/** The site within a radius nearest the touching arm's shoulder (reach rule). */
export interface IAutoMovieMotionHumanTouchSiteReach {
  /** Discriminant of the reach rule. */
  type: "reach";

  /** The radius the rule chooses within, metres. */
  within: number;
}
