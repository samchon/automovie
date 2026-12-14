import type { IAutoMovieVector3 } from "@automovie/interface";

/** One supporting plane with the triple it was read from. */
export interface IPhysicalHullPlane {
  /** The triple's indices, ascending. */
  triple: [number, number, number];

  /** Outward unit normal. */
  normal: IAutoMovieVector3;

  /** The plane's distance from the origin along the normal. */
  offset: number;

  /** Whether each point lies on the plane within the tolerance. */
  member: boolean[];

  /** Ascending point indices lying on the plane within the tolerance. */
  indices: number[];

  /** Whether the membership can hold a triple other than its own. */
  covering: boolean;
}
