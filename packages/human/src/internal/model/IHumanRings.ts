import type { IAutoMovieRingModule } from "@automovie/interface";

/** Neutral sections of the bind, with +X to the left and +Z ahead, retaining the bone of each module. */
export interface IHumanRings {
  readonly modules: readonly IAutoMovieRingModule[];

  /**
   * Permitted surface compression in metres.
   *
   * @minimum 0
   */
  readonly give: number;
}
