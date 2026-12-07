import type {
  AutoMovieHumanSide,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * Both arms fitted, with the seed each arm's own fit was chosen at.
 */
export interface IFitted {
  /**
   * The pose with both arms fitted.
   */
  pose: IAutoMoviePose;

  /**
   * Each arm's seed.
   */
  seeds: Record<AutoMovieHumanSide, IAutoMovieSwivelSeed | null>;

  /**
   * Each arm's own fit's value (`IAutoMovieSeededChainFit.value`); absent
   * where the coupled solve replaced the arms' own fits.
   */
  values: Record<AutoMovieHumanSide, IAutoMovieSeededChainFit["value"]>;
}
