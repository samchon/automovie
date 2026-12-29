import type { IHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/IHullSegmentWorkspace";

/** Buffers that separation reads share one after another. */
export interface ISeparationWorkspace {
  /** Outward binary64 bounds and nearest signed gap for two placed spheres. */
  readonly sphere: { near: number; far: number; distance: number };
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
  /**
   * Core normal, distance and point of A in A's frame. For two spheres,
   * world normal, distinct-centres flag and both world surface points.
   */
  readonly found: Float64Array;
  /** Supporting polygons in the plane of a contact, two numbers a corner. */
  readonly polygons: [Float64Array, Float64Array, Float64Array];
  /**
   * What both supporting features share: 0 for one point, 1 for a length and 2 for
   * an area, then its metres or square metres.
   */
  readonly shared: Float64Array;
  /** Ways out that are nearly as short as the shortest: the gap, then the normal, in A's frame. */
  readonly ways: number[];
  /** The axis of B's disc in A's frame. */
  readonly tilt: Float64Array;
  /** The point of the difference A - B that lies furthest along a direction, without discs. */
  readonly corner: Float64Array;
  /** Such points that a climb keeps. */
  readonly cuts: Float64Array;
  /** The gap that each of them allows, and its change by a turn along two directions. */
  readonly model: Float64Array;
}
