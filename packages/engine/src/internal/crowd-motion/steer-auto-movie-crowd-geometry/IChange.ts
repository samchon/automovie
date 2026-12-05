/**
 * A change of velocity and the half-plane boundary it defines.
 */
export interface IChange {
  /**
   * The boundary's unit direction.
   */
  dx: number;
  dz: number;

  /**
   * The change, metres per second.
   */
  x: number;
  z: number;
}
