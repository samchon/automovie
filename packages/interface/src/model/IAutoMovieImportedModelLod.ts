import type { AutoMovieImportedModelLodLevel } from "./AutoMovieImportedModelLodLevel";
import type { AutoMovieImportedModelProfile } from "./AutoMovieImportedModelProfile";
import type { IAutoMovieImportedHumanoidBone } from "./IAutoMovieImportedHumanoidBone";

/**
 * One manifest-owned imported detail level and its sealed execution facts.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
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

  /** Normalization profile proved for this level. */
  profile: AutoMovieImportedModelProfile;

  /** Level-local authoritative humanoid mapping. */
  humanoidBones: IAutoMovieImportedHumanoidBone[];
}
