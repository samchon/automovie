import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMoviePlantingBranch } from "./IAutoMoviePlantingBranch";
import type { IAutoMoviePlantingGrownOrgan } from "./IAutoMoviePlantingGrownOrgan";
import type { IAutoMovieSoftBounds } from "./IAutoMovieSoftBounds";

/**
 * The derived structure of one planting recipe at its authored growth state.
 *
 * Derivation restarts from the complete recipe without accumulating playback
 * state. Replaying the same admitted inputs under the same numeric
 * implementation repeats that derivation; this record supplies no independently
 * observed cross-host or GPU bit-equality certificate.
 *
 * Every coordinate here is in the recipe's own frame, with the plant's base at
 * the origin. That is what makes one derived structure serve a whole bed: the
 * cluster's placements carry the world transforms, and a renderer composes the
 * two. A consumer that read these as world coordinates would draw forty ferns
 * on top of each other at the origin.
 */
export interface IAutoMoviePlantingState {
  /** Identity of the recipe this structure was derived from. */
  domain: string;

  /** Stage of the growth's age that the structure was derived at; `1` is fully grown. */
  stage: number;

  /**
   * Straight branches, each after the one it stands on and those of the limbs nearer the
   * origin first.
   */
  branches: IAutoMoviePlantingBranch[];

  /** What the branches bear, in the recipe's order of organs. */
  organs: IAutoMoviePlantingGrownOrgan[];

  /**
   * Recipe-frame envelope of emitted stems and organs, or `null` when no
   * geometry emerged. Stem support uses the larger end radius; organ support
   * includes every point of the organ's mesh after emitted scale, rotation and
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
