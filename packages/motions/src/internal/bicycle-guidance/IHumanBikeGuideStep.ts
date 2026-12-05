/**
 * One step: the path distance its print stands at and when it lands, action
 * seconds.
 */
export interface IHumanBikeGuideStep {
  /**
   * Path distance of the print, metres.
   */
  at: number;

  /**
   * Landing second.
   */
  land: number;
}
