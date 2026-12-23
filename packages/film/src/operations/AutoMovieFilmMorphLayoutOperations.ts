import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IMorphCounts } from "../internal/morph-layout/IMorphCounts";
import type { IMorphLimits } from "../internal/morph-layout/IMorphLimits";
import type { IMorphPartition } from "../internal/morph-layout/IMorphPartition";
import type { IMorphTexture } from "../internal/morph-layout/IMorphTexture";
import { partitionMorphs } from "../internal/morph-layout/partitionMorphs";
import { planMorphTextures } from "../internal/morph-layout/planMorphTextures";

/**
 * How the morph targets of a mesh are laid out in textures.
 *
 * The renderer allocates what these functions return and the inventory prices
 * it, so the reported bytes are the allocated ones.
 */
export namespace AutoMovieFilmMorphLayoutOperations {
  /** Group the triangles into pieces that each store only their own targets. */
  export function partition(
    mesh: Pick<IAutoMovieMesh, "contact">,
    vertexCount: number,
    indices: ArrayLike<number>,
    targets: readonly IAutoMovieMeshMorphTarget[],
  ): IMorphPartition {
    return partitionMorphs(mesh, vertexCount, indices, targets);
  }

  /** Plan the textures of one piece within the limits of a device. */
  export function textures(counts: IMorphCounts, limits?: IMorphLimits): IMorphTexture[] {
    return planMorphTextures(counts, limits);
  }
}
