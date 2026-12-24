import type { IAutoMoviePopulationDesign } from "../population/IAutoMoviePopulationDesign";
import type { IAutoMovieEffectRecipe } from "./IAutoMovieEffectRecipe";
import type { IAutoMovieWorldEffectZone } from "./IAutoMovieWorldEffectZone";
import type { IAutoMovieWorldLandmark } from "./IAutoMovieWorldLandmark";
import type { IAutoMovieWorldRoute } from "./IAutoMovieWorldRoute";
import type { IAutoMovieWorldSurface } from "./IAutoMovieWorldSurface";

/**
 * Production world of named spatial constraints, terrain, environmental effects
 * and compact general populations.
 */
export interface IAutoMovieWorldDesign {
  /** Non-blank stable world id. */
  id: string;

  /** World unit. */
  units: "meter";

  /** Named tactical or narrative landmarks. */
  landmarks: IAutoMovieWorldLandmark[];

  /** Queryable surfaces. */
  surfaces: IAutoMovieWorldSurface[];

  /** Named formation routes. */
  routes: IAutoMovieWorldRoute[];

  /** Bounded deterministic environmental-effect recipes. */
  effectRecipes: IAutoMovieEffectRecipe[];

  /** Deterministic effect regions bound to recipes. */
  effectZones: IAutoMovieWorldEffectZone[];

  /** Populations such as a herd, a crowd, trees or debris. */
  populations: IAutoMoviePopulationDesign[];
}
