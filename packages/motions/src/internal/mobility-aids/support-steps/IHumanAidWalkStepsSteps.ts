/**
 * One station's durations on the feet.
 */
export interface IHumanAidWalkStepsSteps {
  /**
   * Duration on both feet as the station opens: a walker frame's first
   * third, and none for a skilled cane or crutch user.
   */
  settle: number;

  /**
   * Duration of the lead step.
   */
  lead: number;

  /**
   * Duration of the trailing step.
   */
  trail: number;
}
