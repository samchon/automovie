import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPosedBody {
  /**
   * Rigid parts in model order, with SI masses, centres and inertia.
   */
  parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[];

  /**
   * Mass-weighted centre in the parts' common frame, metres.
   */
  centre: IAutoMovieVector3;
}
