import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadCanonical,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadCanonicalOf } from "../../../internal/head/head-canonical/humanHeadCanonicalOf";
import { humanHeadCanonicalPrepare } from "../../../internal/head/head-canonical/humanHeadCanonicalPrepare";

/**
 * One canonical original closes calipers and its actual brow-seat tape.
 */
export namespace AutoMovieHumanHeadCanonical {
  /**
   * Calibrate the original once, preserving public guides and lower material.
   */
  export function of(
    input: IAutoMovieHumanHeadLayout,
    bottom: number | undefined,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    places?: IAutoMovieHumanHeadCanonical.IOfPlaces,
  ): IAutoMovieResult<IAutoMovieHumanHeadCanonical.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadCanonicalOf(input, bottom, ears, places);
  }

  /**
   * Prepare the shared family without forcing an unused upper tape solve.
   */
  export function prepare(
    input: IAutoMovieHumanHeadLayout,
    bottom: number | undefined,
    ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
    places?: IAutoMovieHumanHeadCanonical.IOfPlaces,
  ): IAutoMovieResult<IAutoMovieHumanHeadCanonical.IPrepared, IAutoMovieGeometryError, null> {
    return humanHeadCanonicalPrepare(input, bottom, ears, places);
  }
}
