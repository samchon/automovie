import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/**
 * Neutral master mesh and world-space morph targets prepared for tangent-frame
 * transport across live rest-shape edits (#5154).
 */
export interface IHumanTangentFrameTargetInput {
  /** Neutral master rest positions in metres, packed `[x, y, z, ...]`. */
  readonly positions: ArrayLike<number>;

  /** Neutral master area-weighted unit vertex normals, packed `[x, y, z, ...]`. */
  readonly normals: ArrayLike<number>;

  /** Fixed master triangle indices, three per triangle. */
  readonly indices: ArrayLike<number>;

  /** World-space rest morph targets baked on the neutral master mesh. */
  readonly targets: readonly IAutoMovieMeshMorphTarget[];
}
