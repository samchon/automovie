import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Physical mesh input for an independent stage witness.
 *
 * Positions are in metres in skin coordinates (+X forward, +Y up, +Z right).
 * Optional `owners`, `parts` and `charts` are accepted for provenance only and
 * never influence physical geometry, slope or curvature checks.
 */
export interface IHumanStageWitnessMesh {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  /** Optional physical vertex IDs so touching distinct margins never weld by coordinate proximity. */
  readonly physicalVertices?: ArrayLike<number>;
  readonly owners?: ArrayLike<number>;
  readonly parts?: readonly string[];
  readonly charts?: ArrayLike<number>;
  readonly normals?: ArrayLike<number> | null;
  readonly sideOf?: (point: AutoMovieVector3Tuple) => "left" | "right" | "midline";
}
