import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyAdiposity } from "../body-anatomy/humanBodyAnatomyAdiposity";
import { humanBodyAnatomyResolve } from "../body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexCoordinate } from "../body-anatomy/humanBodyAnatomySexCoordinate";

/**
 * A shape prior's coordinate, derived from the person's measures: the shape
 * priors were fitted on three coordinates with no published definition, which
 * are no longer inputs. `masculineFeminine` is the end of the person's sex
 * ({@link AutoMovieHumanBodyAnatomy.sexCoordinate}), `fat` the adiposity the
 * measured fat percentage implies
 * ({@link AutoMovieHumanBodyAnatomy.adiposity}), and `muscularity` the priors'
 * mean body, zero: no published measure of lean mass is an input, and the
 * limbs' muscle follows their measured girths.
 *
 * @param params Public input.
 * @param name The coordinate.
 * @returns Its value, -1 to 1.
 */
export function humanBodyLawSlider(
  params: IAutoMovieHumanParameters,
  name: "fat" | "muscularity" | "masculineFeminine",
): number {
  if (name === "muscularity") return 0;
  const measures: IAutoMovieHumanBodyMeasures =
    humanBodyAnatomyResolve(params);
  if (name === "masculineFeminine")
    return humanBodyAnatomySexCoordinate(measures);
  return humanBodyAnatomyAdiposity(measures);
}
