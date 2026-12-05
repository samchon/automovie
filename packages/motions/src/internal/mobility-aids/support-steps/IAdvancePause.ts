/**
 * The hold after an advance, in seconds from the action's start.
 */
export interface IAdvancePause {
  /**
   * Both feet reach the station.
   */
  start: number;

  /**
   * The route clock goes on.
   */
  end: number;
}
