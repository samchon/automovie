/**
 * A car's front in its own frame, metres.
 */
export interface IVehicleFront {
  /**
   * The leading face along `+Z`.
   */
  front: number;

  /**
   * The top of the leading edge, the bonnet's front, above the car's origin.
   */
  top: number;

  /**
   * The bumper's lower face above the car's origin.
   */
  bottom: number;

  /**
   * Half the front's width across `X`.
   */
  half: number;

  /**
   * The bonnet's length back from the leading face.
   */
  length: number;

  /**
   * The highest top of all the car's colliders, its roof, above its origin.
   */
  roof: number;
}
