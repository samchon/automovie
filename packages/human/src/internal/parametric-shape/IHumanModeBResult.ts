import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Result of one Mode-B linear shape-basis evaluation (#5154).
 */
export interface IHumanModeBResult {
  /** Evaluated rest vertex positions in metres, packed `[x, y, z, ...]`. */
  readonly positions: Float64Array;

  /**
   * Accumulated linear joint/segment rest-origin offsets in millimetres,
   * containing only segments moved by active basis components.
   */
  readonly jointOffsets: ReadonlyMap<string, AutoMovieVector3Tuple>;

  /** True when every basis weight was zero and base positions copied verbatim. */
  readonly identity: boolean;
}
