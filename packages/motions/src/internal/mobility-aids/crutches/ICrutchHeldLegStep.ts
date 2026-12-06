/**
 * One level of a flight: solid below its height from where it begins.
 */
export interface ICrutchHeldLegStep {
  /**
   * Where it begins ahead of the origin, metres.
   */
  from: number;

  /**
   * Its height, world metres.
   */
  height: number;
}
