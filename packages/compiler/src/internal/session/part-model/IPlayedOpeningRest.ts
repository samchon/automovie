import type { IAutoMovieRigSolid } from "@automovie/interface";

/** One thing that rests in an opening. */
export interface IPlayedOpeningRest {
  /**
   * Path of the thing, its names joined by slashes. The wall and a model that no body stands
   * for have that of the opening.
   */
  readonly id: string;

  /** Its solids in the world. */
  readonly solids: readonly IAutoMovieRigSolid[];
}
