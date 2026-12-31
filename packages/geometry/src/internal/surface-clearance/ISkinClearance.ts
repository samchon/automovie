/** Bound of the skinned or bone-attached surface at rest outside each link's convex solids. */
export interface ISkinClearance {
  /**
   * Link id to an upper bound of how far its surface at rest stands outside its convex solids,
   * metres (`Infinity` if unmeasurable). A triangle shared by several links counts whole for each.
   */
  readonly far: ReadonlyMap<string, number>;

  /** Whether any part referenced a bone or skin joint belonging to no link of the rig. */
  readonly lost: boolean;
}
