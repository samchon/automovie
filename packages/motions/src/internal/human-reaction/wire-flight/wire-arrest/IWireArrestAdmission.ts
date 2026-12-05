/**
 * The fall's speed at the arrest and the room left to stop in.
 */
export interface IWireArrestAdmission {
  /**
   * The speed after the free drop, `sqrt(2 g drop)`, m/s.
   */
  speed: number;

  /**
   * The room above the stop after the drop, metres.
   */
  room: number;

  /**
   * The deceleration the stop needs, `speed² / (2 room)`, m/s².
   */
  needed: number;
}
