import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { partitionConvexHull } from "../internal/convex-fracture/partitionConvexHull";

/** Prepare deterministic convex fragments before their displayed motion. */
export namespace AutoMovieGeometryConvexFracture {
  /** One closed shard of the source hull. */
  export interface IShard {
    /** Ordinal of the site that owns this shard. */
    readonly site: number;
    /** Outward mesh in the source hull's local metre frame. */
    readonly mesh: IAutoMovieMesh;
  }

  /**
   * Partition a convex hull into the bounded Voronoi cells of its sites.
   *
   * Process bisectors in distance order. Each clips the current vertices and
   * introduces only intersections containing the new plane. A site at least
   * twice the distance of the current cell's farthest corner cannot cut it.
   * Bisector side tests, intersections and this cutoff use exact rationals.
   * Each hull face gives its exact area vector and passes through the furthest
   * corner along it, so a turned or many-sided hull, whose face corners are
   * planar only up to rounding, is partitioned as it stands. Vertex positions
   * are rounded once for the mesh builder: a represented corner lies within
   * half a binary64 step per coordinate of the exact one, and corners closer
   * than 1e-9 of the cell's extent become one.
   *
   * @param corners Finite shape-local points defining the convex hull, metres.
   * @param sites Distinct finite sites on or inside the hull, in the same frame.
   * @returns Closed shards in site order and findings from unresolved cells.
   *   Their shared faces belong to both cells without overlapping volume.
   * @see https://github.com/bulletphysics/bullet3/blob/d3afe76132fc76b0f9b2359cbaef47a3766e7fbb/examples/VoronoiFracture/VoronoiFractureDemo.cpp
   */
  export function partition(
    corners: readonly IAutoMovieVector3[],
    sites: readonly IAutoMovieVector3[],
  ): IAutoMovieResult<IShard[], IAutoMovieGeometryError, IShard[] | null> {
    return partitionConvexHull(corners, sites);
  }
}
