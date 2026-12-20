/** One consumer's slab policy. */
export interface IAxisAlignedClipPolicy {
  /** Whether the second point is the segment's end or the ray's direction. */
  vector: "endpoint" | "direction";

  /** Largest admitted parameter: one for a segment, the reach for a ray. */
  limit: number;

  /** Outward margin added to both box faces on every clipped axis. */
  padding?: number;

  /** Step magnitude below which an axis counts as parallel. */
  parallelTolerance: number;

  /** Whether a step exactly equal to the tolerance is also parallel. */
  parallelEquality: boolean;

  /** Whether a zero-length touch is admitted, not only a positive overlap. */
  acceptsTouch: boolean;
}
