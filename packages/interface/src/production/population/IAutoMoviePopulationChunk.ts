import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieFormationBounds } from "../formation/IAutoMovieFormationBounds";

/** A range of slots that a reader regenerates and culls on its own. */
export interface IAutoMoviePopulationChunk {
  /** Zero-based index of the chunk. */
  index: number;

  /** First slot. */
  start: number;

  /** Number of slots. */
  count: number;

  /**
   * Slots that no node replaces for the whole shot. The slot of a hero with `from`
   * or `to` counts.
   */
  anonymousCount: number;

  /** Box about the places of the members in the world, without their models. */
  bounds: IAutoMovieFormationBounds;

  /** Mean of those places. */
  centroid: IAutoMovieVector3;
}
