import type { IAutoMovieRingModule } from "@automovie/interface";

import type { IHumanFigureParts } from "./IHumanFigureParts";

/** Neutral sections of the bind, with +X to the left and +Z ahead, retaining the bone of each module. */
export interface IHumanRings {
  readonly modules: readonly IAutoMovieRingModule[];

  /** The bones that a drawing of the modules presses, turns and marks. */
  readonly parts: IHumanFigureParts;

  /**
   * Permitted surface compression in metres.
   *
   * @minimum 0
   */
  readonly give: number;
}
