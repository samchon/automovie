/** The lowest point of a patch's goal geometry and its compression. */
export interface IPhysicalSupportTrackingLowest {
  /** World height of the lowest convex point, in metres. */
  height: number;

  /** The material's maximum compression in metres; 0 if rigid. */
  compression: number;
}
