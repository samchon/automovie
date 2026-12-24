import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMoviePlantingBranch } from "./IAutoMoviePlantingBranch";
import type { IAutoMoviePlantingFoliage } from "./IAutoMoviePlantingFoliage";
import type { IAutoMoviePlantingLeaf } from "./IAutoMoviePlantingLeaf";
import type { IAutoMovieSoftBounds } from "./IAutoMovieSoftBounds";

/**
 * The derived structure of one planting recipe at its authored growth state.
 *
 * Derivation restarts from the complete recipe without accumulating playback
 * state. Replaying the same admitted inputs under the same numeric
 * implementation repeats that derivation; this record supplies no independently
 * observed cross-host or GPU bit-equality certificate.
 *
 * Every coordinate here is in the recipe's own frame, with the trunk's base at
 * the origin. That is what makes one derived structure serve a whole bed: the
 * cluster's placements carry the world transforms, and a renderer composes the
 * two. A consumer that read these as world coordinates would draw forty ferns
 * on top of each other at the origin.
 */
export interface IAutoMoviePlantingState {
  /** Identity of the recipe this structure was derived from. */
  domain: string;

  /** Growth state the structure was derived at. */
  stage: number;

  /** Branch segments in a stable depth-first authored order. */
  branches: IAutoMoviePlantingBranch[];

  /** Leaf occurrences, in the order of the branches that bear them. */
  leaves: IAutoMoviePlantingLeaf[];

  /**
   * The leaf's mesh, as {@link IAutoMoviePlantingFoliage.leaf} states it; absent
   * where the recipe leaves it to the stock blade.
   */
  leaf?: IAutoMovieMesh;

  /**
   * Recipe-frame envelope of emitted stems and leaves, or `null` when no
   * geometry emerged. Stem support uses the larger end radius; leaf support
   * includes every point of the leaf's mesh after emitted scale, rotation and
   * translation. Installation consumers carry its eight corners through each
   * member transform before checking clearance.
   */
  bounds: IAutoMovieSoftBounds | null;

  /**
   * What the plant misses of its recipe, such as the branches behind a stated budget.
   * The plant is what could be grown. Absent when nothing is missed.
   */
  findings?: readonly IAutoMovieGeometryError[];
}
