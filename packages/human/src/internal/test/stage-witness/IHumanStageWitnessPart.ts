import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Independent physical presence witness for a requested part or digit. */
export interface IHumanStageWitnessPart {
  readonly feature: string;
  readonly side: "left" | "right" | "midline";
  /** Physical location in metres where the requested part must have retained surface triangles. */
  readonly probe: AutoMovieVector3Tuple;
  /** Search radius around `probe` in metres. */
  readonly radius: number;
  /** Minimum physical triangle count intersecting or centered inside `radius` (default 1). */
  readonly minTriangles?: number;
  /** Optional required part owner name when `mesh.owners` and `mesh.parts` are supplied. */
  readonly owner?: string;
  /** Require triangle centroids to lie on `side` when `side !== "midline"`. */
  readonly requireSideMatch?: boolean;
}
