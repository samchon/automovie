/**
 * The nearest wrist on the circle traced by rotating a palm about its contact
 * normal.
 */
export interface ICarriedWristCircle {
  /**
   * Distance from the fixed shoulder to that wrist, metres.
   */
  distance: number;
  /**
   * Signed turn about the outward normal, degrees.
   */
  degrees: number;
}
