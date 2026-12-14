import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadCanonical,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanPair,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadCanonicalPrepare } from "./humanHeadCanonicalPrepare";

/**
 * Calibrate the original once, preserving public guides and lower material.
 */
export function humanHeadCanonicalOf(
  input: IAutoMovieHumanHeadLayout,
  bottom: number | undefined,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  places?: IAutoMovieHumanHeadCanonical.IOfPlaces,
): IAutoMovieResult<IAutoMovieHumanHeadCanonical.IOutput, IAutoMovieGeometryError, null> {
  const prepared = humanHeadCanonicalPrepare(input, bottom, ears, places);
  return prepared.success
    ? { success: true, value: prepared.value.closed() }
    : prepared;
}
