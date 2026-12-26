/** Maximum skinned or bone-attached surface excursion outside each link's convex solids. */
export interface ISkinClearance {
  /** Link id to farthest surface excursion outside its convex solids, metres (`Infinity` if unmeasurable). */
  readonly far: ReadonlyMap<string, number>;

  /** Whether any part referenced a bone or skin joint belonging to no link of the rig. */
  readonly lost: boolean;
}
