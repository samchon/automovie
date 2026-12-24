import type { IAutoMovieFormationGrounding } from "../formation/IAutoMovieFormationGrounding";
import type { IAutoMovieWorldRoute } from "../scene/IAutoMovieWorldRoute";
import type { IAutoMoviePopulationDesign } from "./IAutoMoviePopulationDesign";

/**
 * What says where each member of a population stands: its layout and frame, the
 * ground that carries it and the routes that it can follow. A compiled population
 * is one, and so is a design with the routes and the ground of its world.
 */
export interface IAutoMoviePopulationPlacement
  extends Pick<
      IAutoMoviePopulationDesign,
      "id" | "count" | "layout" | "blocks" | "anchor" | "facingDeg" | "lean" | "seed"
    >,
    IAutoMovieFormationGrounding {
  /**
   * The routes of the world, for the layouts that name one. A layout whose route
   * is not among them has no place for its members.
   */
  routes?: readonly IAutoMovieWorldRoute[];
}
