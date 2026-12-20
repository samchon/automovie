import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";

/**
 * Result of quickhull triangulation for convex-hull face extraction.
 */
export interface IPhysicalHullMesh {
  /** Flat index triples of all surviving counter-clockwise hull triangles. */
  readonly triangles: number[];

  /** Surviving hull triangles with neighbour adjacency intact. */
  readonly faces: readonly IPhysicalHullTriangle[];

  /** Input point indices not added to any hull triangle (interior or coplanar). */
  readonly discarded: readonly number[];
}
