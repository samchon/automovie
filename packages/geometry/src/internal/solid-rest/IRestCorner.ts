/**
 * A ball of the common hull, from the centre of mass in world axes, metres. A sharp corner has the radius 0.
 */
export interface IRestCorner {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
}
