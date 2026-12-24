/** How often the counts of a surface network are divided, and whether that is enough. */
export interface ISurfaceDivisions {
  /** Cage segments along each segment that the tier states. */
  readonly divisions: number;

  /** Distance from the surface in metres where the stated one is not reached, or null. */
  readonly missed: number | null;
}
