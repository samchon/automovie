/** Nearest surfaces on one outward witness segment. */
export interface IGarmentWitnessHit {
  /**
   * The sampled triangle has no area or turns against the smooth skin normal
   * at its centroid, so it has no outward direction and nothing was cast.
   */
  degenerate: boolean;

  /**
   * Other skin encloses the sample: the skin's winding number just above it
   * reaches one half in magnitude. Read only where the nearest surfaces
   * include the inner side of a shell triangle, and false elsewhere.
   */
  enclosed: boolean;

  /** Distance to the nearest surface in metres, or null without one. */
  distance: number | null;

  /** Shell index of each surface at that distance, or -1 for skin. */
  owners: number[];

  /** Whether each of those surfaces turns its outer side toward the sample. */
  fronts: boolean[];

  /**
   * Whether each of those surfaces is a shell triangle whose wound normal
   * agrees with the smooth skin normals at its anchors; false for skin.
   */
  aligned: boolean[];
}
