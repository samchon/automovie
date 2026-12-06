/**
 * One part's clearance over one obstacle: its need, its lowest point from the
 * centre of mass and its window after takeoff.
 */
export interface IEquineFlightLimit {
  /**
   * Metres the part's lowest point must rise.
   */
  need: number;
  /**
   * Height of that point above the centre of mass, metres.
   */
  up: number;
  /**
   * Fore-aft position of the part ahead of the centre of mass, metres.
   */
  ahead: number;
  /**
   * Seconds after takeoff the part reaches the obstacle.
   */
  first: number;
  /**
   * Seconds after takeoff the part leaves it.
   */
  last: number;
}
