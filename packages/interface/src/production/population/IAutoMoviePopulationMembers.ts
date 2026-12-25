import type { IAutoMovieCompiledInstancePrototype } from "../subject/IAutoMovieCompiledInstancePrototype";
import type { IAutoMovieInstanceVariation } from "../subject/IAutoMovieInstanceVariation";
import type { IAutoMoviePopulationDesign } from "./IAutoMoviePopulationDesign";
import type { IAutoMoviePopulationPlacement } from "./IAutoMoviePopulationPlacement";

/**
 * What a population needs to regenerate each of its members. A compiled
 * population is one.
 */
export interface IAutoMoviePopulationMembers extends IAutoMoviePopulationPlacement {
  /** What differs from member to member. */
  variation: IAutoMovieInstanceVariation;

  /** The groups that a member may show, with the `default` first. */
  prototypes: readonly Pick<
    IAutoMovieCompiledInstancePrototype,
    "id" | "model" | "weight"
  >[];

  /** The members that a node of the scene shows. */
  heroes?: readonly IAutoMoviePopulationDesign.IHero[];
}
