import type { IAutoMovieExplicitInstanceTransform } from "../subject/IAutoMovieExplicitInstanceTransform";

/** Members whose places are stated one by one in the frame of the population. */
export interface IAutoMoviePopulationLayoutExplicit {
  /** The place of each member is stated. */
  kind: "explicit";

  /** One place for each member, in the order of their slots. */
  transforms: IAutoMovieExplicitInstanceTransform[];
}
