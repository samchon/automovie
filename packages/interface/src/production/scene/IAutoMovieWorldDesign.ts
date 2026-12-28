import type { IAutoMoviePopulationDesign } from "../population/IAutoMoviePopulationDesign";
import type { IAutoMovieWorldRoute } from "./IAutoMovieWorldRoute";
import type { IAutoMovieWorldSurface } from "./IAutoMovieWorldSurface";

/**
 * Remaining world-design surface, route and population contract kept until D4
 * moves populations onto compiled places. Landmarks and effect zones live on
 * environments (`IAutoMovieEnvironmentDeclaration`) and effect inputs.
 */
export interface IAutoMovieWorldDesign {
  /** Non-blank stable world id. */
  id: string;

  /** World unit. */
  units: "meter";

  /** Queryable surfaces (retained until D4). */
  surfaces: IAutoMovieWorldSurface[];

  /** Named formation routes (retained until D4). */
  routes: IAutoMovieWorldRoute[];

  /** Populations such as a herd, a crowd, trees or debris (retained until D4). */
  populations: IAutoMoviePopulationDesign[];
}
