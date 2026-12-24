/** A place or a direction in the plane of a ground. */
export interface IPlanePoint {
  /** Along `+X` of the ground, metres. */
  readonly x: number;

  /** Along `+Z` of the ground, metres. */
  readonly z: number;
}
