import type { IArmPart } from "./IArmPart";

/**
 * A segment of the arm and one of the rest of the body it is read against.
 */
export interface IArmPair {
  /**
   * The arm's segment.
   */
  readonly i: number;

  /**
   * The body's segment.
   */
  readonly j: number;

  /**
   * The distance of their centres at which their bounding spheres meet.
   */
  readonly reach: number;

  /**
   * Certified lower squared distance proving the bounding spheres do not meet,
   * or Infinity when the ordinary square root does not certify reach.
   */
  readonly outsideSquared: number;

  /**
   * The arm's part.
   */
  readonly mine: IArmPart;

  /**
   * The body's part.
   */
  readonly theirs: IArmPart;

  /**
   * Reference depths for the arm's probes in the body's segment.
   */
  readonly overBaseline: Float64Array;

  /**
   * Reference depths for the body's probes in the arm's segment.
   */
  readonly underBaseline: Float64Array;

  /**
   * Packed active (non-Infinity baseline) arm probes `[x, y, z, base, ...]`.
   */
  readonly overPacked: Float64Array;

  /**
   * Packed active (non-Infinity baseline) body probes `[x, y, z, base, ...]`.
   */
  readonly underPacked: Float64Array;
}
