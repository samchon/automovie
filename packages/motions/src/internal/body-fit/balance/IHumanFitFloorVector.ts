/**
 * A point or direction on the floor plane: world x and z, metres for a point
 * and unit length for a normal or a side's direction.
 */
export interface IHumanFitFloorVector {
  /**
   * The world x.
   */
  x: number;

  /**
   * The world z.
   */
  z: number;
}
