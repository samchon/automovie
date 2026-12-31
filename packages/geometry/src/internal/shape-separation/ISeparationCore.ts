import type { ISeparationDisc } from "./ISeparationDisc";

/**
 * A convex solid as a point, a segment, a flat face or a polytope, grown by a
 * flat disc where it has one and then by a radius, in the frame of the bone that
 * carries it.
 */
export interface ISeparationCore {
  readonly count: number;
  /** Axis of a verified polygon extrusion in the solid's original frame. */
  readonly extrusion?: "x" | "y" | "z";
  /** Three coordinates per vertex. */
  readonly vertices: Float64Array;
  /** The outward unit normal and the offset of each face. */
  readonly faces: Float64Array;
  /** First loop entry of each face, with the end after the last. */
  readonly starts: Int32Array;
  /** Vertices of the faces, counter-clockwise seen from outside. */
  readonly loops: Int32Array;
  /**
   * Fifteen numbers per edge: a point, the unit direction, the normals of the
   * faces beside it, and a direction between those normals. A segment has one
   * edge with no face, so those nine numbers are zero.
   */
  readonly edges: Float64Array;
  /** The two faces beside each edge, -1 where there is none. */
  readonly sides: Int32Array;
  readonly radius: number;
  /** The disc that grows it, or `null` for none. */
  readonly disc: ISeparationDisc | null;
  /** Centre and radius of a sphere around the grown solid. */
  readonly centre: Float64Array;
  /**
   * Three local coordinates per vertex relative to {@link centre}, preserved before
   * adding large shape-transform translations (e.g. `Y = 2^54`).
   */
  readonly offsets?: Float64Array;
  /** Original translation and turned corners when centring around a mean could round them. */
  readonly origin?: Float64Array;
  readonly corners?: Float64Array;
  /** Original solid coordinates before the turn that produced the corners. */
  readonly source?: Float64Array;
  /** Solid quaternion in xyzw order, followed for a mesh by its link quaternion. */
  readonly turns?: Float64Array;
  /** Outward displacement bound from rounding a solid's rotated corners. */
  readonly turnError?: number;
  /** Translation-free support data when a bone-space sum can erase a feature. */
  readonly local?: ISeparationCore;
  /** Low components of a composed world translation for a live mesh triangle. */
  readonly translationError?: Float64Array;
  readonly reach: number;
  /** The two ends and the radius of a capsule around the grown solid. */
  readonly axis: Float64Array;
  readonly girth: number;
  /** Height below which vertices count as one supporting feature, metres. */
  readonly tolerance: number;
}
