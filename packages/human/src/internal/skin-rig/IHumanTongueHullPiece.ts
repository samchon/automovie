import type { AutoMovieGeometryConvexHullOperations } from "@automovie/geometry";

/** One anatomical tongue piece's rest convex-hull topology for deformed SDF evaluation. */
export interface IHumanTongueHullPiece {
  /** Anatomical longitudinal partition of the procedural tongue mesh. */
  readonly name: "tongue_back" | "tongue_middle" | "tongue_tip";

  /** Rest convex-hull topology referencing original tongue vertex indices. */
  readonly hull: AutoMovieGeometryConvexHullOperations.IDeformedConvexHull;

  /**
   * Number of tongue vertices partitioned into this piece at rest.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly vertexCount: number;
}
