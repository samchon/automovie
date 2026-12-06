import type { IAutoMovieConicFieldJet } from "@automovie/interface";

import { AD } from "../engineConicFieldJet/AD";

/** The z component of `a × b` for jet-valued 2D vectors. */
export function crossJet(
  a: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
  b: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet],
): IAutoMovieConicFieldJet.IJet {
  return AD.subtract(AD.multiply(a[0], b[1]), AD.multiply(a[1], b[0]));
}
