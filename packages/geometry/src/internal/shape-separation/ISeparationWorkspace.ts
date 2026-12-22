import type { IHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/IHullSegmentWorkspace";

/** Buffers that separation reads share one after another. */
export interface ISeparationWorkspace {
  readonly simplex: IHullSegmentWorkspace;
  /** The rotation by rows and the translation that carry B's frame into A's. */
  readonly relative: Float64Array;
  /** The axis of B's capsule in A's frame. */
  readonly axis: Float64Array;
  /** Where the capsules of both cores come closest along their axes. */
  readonly shares: Float64Array;
  /** The edges of A and of B, in A's frame, that a search over pairs keeps. */
  readonly edges: [Float64Array, Float64Array];
  /**
   * What each face of A and of B found: its depth, then the furthest vertex
   * behind it in the other core's frame.
   */
  readonly behind: [Float64Array, Float64Array];
  /** The normal, the distance and the point of A of the cores, in A's frame. */
  readonly found: Float64Array;
  /** Supporting polygons in the plane of a contact, two numbers a corner. */
  readonly polygons: [Float64Array, Float64Array, Float64Array];
}
