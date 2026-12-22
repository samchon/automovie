import type { ICubicKnotWeights } from "./ICubicKnotWeights";

/** One lofted part, sampled for distance queries. */
export interface ILoftSolid {
  readonly detail: number;
  /** Rings of equal size, between the start and the end point if it has them. */
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  /** Sketch number along the part and share around it, per vertex. */
  readonly charts: Float64Array;
  /** Share with which each vertex counts in a merge. Absent: fully. */
  readonly trust?: Float64Array;
  /** Sketches after which a ring comes back to the first. Zero for open lofts. */
  readonly period: number;
  readonly triangles: Int32Array;
  /** Bounds of the hierarchy's nodes, six numbers each, the root first. */
  readonly bounds: Float64Array;
  /** Two numbers per node: children, or first triangle and negative count. */
  readonly nodes: Int32Array;
  /** Area vector, centre and radius per node, seven numbers each. */
  readonly dipoles: Float64Array;
  /** Triangle that answered the last query. The next one starts from it. */
  readonly recent: Int32Array;
  /**
   * Ball free of surface: centre, square radius, and -1 inside or 1 outside.
   * Queries in it need no new test of their side.
   */
  readonly ball: Float64Array;
  /** How rings read the sketches, for fitting. */
  readonly rings: ILoftSolid.IRings;
}

export namespace ILoftSolid {
  export interface IRings {
    /** Sketch behind each weight of `along`. -1 and the count are the ends. */
    readonly sequence: readonly { readonly row: number; readonly turned: boolean }[];
    readonly along: ICubicKnotWeights;
    readonly around: ICubicKnotWeights;
  }
}
