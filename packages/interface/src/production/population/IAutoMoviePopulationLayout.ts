import type { IAutoMoviePopulationLayoutExplicit } from "./IAutoMoviePopulationLayoutExplicit";
import type { IAutoMoviePopulationLayoutGrid } from "./IAutoMoviePopulationLayoutGrid";
import type { IAutoMoviePopulationLayoutPath } from "./IAutoMoviePopulationLayoutPath";
import type { IAutoMoviePopulationLayoutScatter } from "./IAutoMoviePopulationLayoutScatter";

/**
 * Where the members of a population stand in its own frame: on a lattice, along a
 * course, strewn over a region, or each at a stated place.
 */
export type IAutoMoviePopulationLayout =
  | IAutoMoviePopulationLayoutGrid
  | IAutoMoviePopulationLayoutPath
  | IAutoMoviePopulationLayoutScatter
  | IAutoMoviePopulationLayoutExplicit;
