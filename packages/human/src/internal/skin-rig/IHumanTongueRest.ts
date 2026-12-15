import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

/** Cold inputs for baking consonant tongue contacts in `prepareHumanSkin`. */
export interface IHumanTongueRest {
  mouth: IAutoMovieHumanOralAnatomy;

  /** Distance from the floor to the dorsum at rest, in metres. */
  thickness: number;
}
