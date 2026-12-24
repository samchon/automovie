import type { IAutoMoviePopulationLayoutAlongRoute } from "./IAutoMoviePopulationLayoutAlongRoute";
import type { IAutoMoviePopulationLayoutArc } from "./IAutoMoviePopulationLayoutArc";
import type { IAutoMoviePopulationLayoutExplicit } from "./IAutoMoviePopulationLayoutExplicit";
import type { IAutoMoviePopulationLayoutGrid } from "./IAutoMoviePopulationLayoutGrid";
import type { IAutoMoviePopulationLayoutScatter } from "./IAutoMoviePopulationLayoutScatter";
import type { IAutoMoviePopulationLayoutWedge } from "./IAutoMoviePopulationLayoutWedge";

/** Where the members of a population stand in its own frame. */
export type IAutoMoviePopulationLayout =
  | IAutoMoviePopulationLayoutGrid
  | IAutoMoviePopulationLayoutWedge
  | IAutoMoviePopulationLayoutArc
  | IAutoMoviePopulationLayoutScatter
  | IAutoMoviePopulationLayoutAlongRoute
  | IAutoMoviePopulationLayoutExplicit;
