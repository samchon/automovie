import type { IImplicitContactRings } from "./IImplicitContactRings";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";

/**
 * Pair-independent region queries shared across contact preparations of one
 * mesh: rest fields, watertight surface factories, rest-refit surfaces,
 * region-interior triangles, the 1 µm vertex weld and seam geodesics.
 *
 * Each query is a pure function of the constructor input, filled lazily on
 * first demand and once per region or ordered region pair, so sharing the
 * index across several `prepareImplicitRegions` instances (one per baked
 * hinge joint) computes every shared query once with bit-identical results
 * instead of rescanning the whole triangle buffer per joint.
 */
export interface IImplicitRegionIndex {
  /**
   * Borrow region `r`'s vertices in increasing mesh order. Do not modify
   * the shared array. A custom index may omit this query to let contact
   * preparation derive the lists from the mesh labels.
   */
  membersOf?(r: number): Int32Array;

  /** Original directed seam edges, borrowed across coordinate-only edits. */
  seamEdgesOf?(key: number): readonly (readonly [number, number])[];

  /** Rest-trilinear sampler of region `r`'s compact Hermite field. */
  gridOf(
    r: number,
  ): (x: number, y: number, z: number, gradient?: Float64Array) => number;

  /** Factory of posed/rest surface queries of region `r`, null when empty. */
  surfaceFactoryOf(r: number): (() => IRegionSurfaceQuery) | null;

  /**
   * Rest surface of region `r` refit once against the rest positions and
   * never re-refit, or null when the region has no members.
   */
  restSurfaceOf(r: number): IRegionSurfaceQuery | null;

  /**
   * Packed `[a, b, c, ...]` vertex triples of the triangles lying entirely in
   * region `r` in triangle-buffer order, or null when no indices were given.
   */
  regionTrisOf(r: number): Int32Array | null;

  /**
   * Region-scoped welded multi-source Dijkstra geodesic distance of each
   * `selfR` member from the seam with `partnerR`, bounded by the pair's
   * reach, or null when the regions share no mesh seam.
   */
  geodesicToPartner(
    selfR: number,
    partnerR: number,
  ): Map<number, number> | null;

  /**
   * Welded interior 1-ring topology and inverse-rest-length edge weights of
   * region `r` for post-contact tangential smoothing, or null when the region
   * has no interior triangles.
   */
  regionRingsOf?(r: number): IImplicitContactRings | null;
}
