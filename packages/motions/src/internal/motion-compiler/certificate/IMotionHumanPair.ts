/** Two of one body's collider segments kept apart. */
export interface IMotionHumanPair {
  /** One segment's place in the body's list. */
  part: number;

  /** The other's. */
  other: number;

  /** The overlap the pair may keep, metres. */
  overlap: number;
}
