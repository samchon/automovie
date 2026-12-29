/** Two placed spheres on one exact grid of spacing 2 to the power scale. */
export interface ISphereSeparationGrid {
  /** Radii in slots 1 and 2, world centres in slots 3 to 5 and 6 to 8. */
  readonly grid: bigint[];
  /** Signed sum of the radii. */
  readonly radius: bigint;
  /** Squared distance between the centres. */
  readonly squared: bigint;
  readonly scale: number;
}
