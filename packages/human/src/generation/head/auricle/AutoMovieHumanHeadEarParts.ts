import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadEarPartsOf } from "../../../internal/head/head-ear-parts/humanHeadEarPartsOf";

/**
 * Each auricle is one folded sheet on a closed scalp port. A cut runs
 * from the head over the helix, across the antihelix and its two crura,
 * then into the conchal floor. The controls and points use calibration
 * millimetres after the independent left and right measurements are scaled.
 */
export namespace AutoMovieHumanHeadEarParts {
  /**
   * Both auricles and their parts.
   *
   * @param plan The landmark skeleton.
   * @param mass The actual original head source shared by this composition.
   * @param ears The two auricles' inputs, world mm.
   * @param tops Each auricle's top height, calibration mm, from its published
   *   place over the tragion.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    mass: IAutoMovieViewPart,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    tops?: IAutoMovieHumanPair<number>,
    attempts?: IAutoMovieHumanHeadDome.IAttempt[],
  ): IAutoMovieHumanHeadFeatures.IFeature[] {
    return humanHeadEarPartsOf(plan, mass, ears, tops, attempts);
  }
}
