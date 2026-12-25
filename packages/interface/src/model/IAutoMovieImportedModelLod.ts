import type { AutoMovieImportedModelLodLevel } from "./AutoMovieImportedModelLodLevel";

/**
 * One manifest-owned detail level of an imported model.
 */
export interface IAutoMovieImportedModelLod {
  /** Name of the level; the model's list orders the levels. */
  level: AutoMovieImportedModelLodLevel;

  /**
   * Triangles that the level draws. A request that states a limit chooses by them.
   * Absent when they were not counted.
   *
   * @type uint
   */
  triangles?: number;

  /** Manifest-owned model path. */
  asset: string;

  /** SHA-256 of this level's model bytes. */
  digest: string;
}
