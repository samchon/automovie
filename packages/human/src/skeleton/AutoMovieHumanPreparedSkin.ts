import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IPrepareHumanSkinOptions } from "../internal/skin-rig/IPrepareHumanSkinOptions";
import { prepareHumanSkin } from "../internal/skin-rig/prepareHumanSkin";

/**
 * Prepare an immutable skinned realistic Human shape for zero-regeneration
 * posing across independent runtime instances.
 */
export namespace AutoMovieHumanPreparedSkin {
  /** Optional configuration when preparing a realistic Human skin. */
  export type IPrepareOptions = IPrepareHumanSkinOptions;

  /**
   * Prepare one immutable skinned realistic Human from its realized neutral
   * skin mesh and anatomical segment frames.
   *
   * Derives the 55-bone humanoid skeleton and 6 VRM 1.0 roll-constrained twist
   * helpers, evaluates MPFB2-calibrated shape-invariant weights over normalized
   * material coordinates, welds cross-owner seam duplicates (while keeping
   * upper and lower lips distinct), and attaches joint-driven corrective morph
   * targets.
   */
  export function prepare(
    mesh: Pick<
      IAutoMovieConstructionRealization.IMesh,
      "positions" | "indices" | "coordinates" | "owners"
    >,
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    options: IPrepareOptions = {},
  ): IAutoMovieHumanPreparedSkin {
    return prepareHumanSkin(mesh, frames, options);
  }
}
