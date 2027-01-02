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
  /** Physical paths retained through registration and compaction, in current vertex indices. */
  readonly boundaries?: Readonly<Record<string, ArrayLike<number>>>;
  /** An explicit endpoint classification from the drawing, when carried by this stage. */
  readonly openBoundaries?: ReadonlySet<string> | readonly string[];
  readonly owners?: ArrayLike<number>;
  readonly parts?: readonly string[];
  readonly charts?: ArrayLike<number>;
  /** On the sealed skin, each occurrence carries the normal of its complete physical fan. */
  readonly normals?: ArrayLike<number> | null;
  readonly sideOf?: (point: AutoMovieVector3Tuple) => "left" | "right" | "midline";
}
