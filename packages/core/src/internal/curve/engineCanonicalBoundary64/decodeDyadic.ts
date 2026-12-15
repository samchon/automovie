import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../../math/algebra/AutoMovieCoreMath";
import type { CanonicalDyadic } from "./CanonicalDyadic";
import { normalizeDyadic } from "./normalizeDyadic";

export function decodeDyadic(value: number): CanonicalDyadic {
  const exact: IAutoMovieBinary64Dyadic =
    AutoMovieCoreMath.decomposeFiniteBinary64(value);
  return normalizeDyadic(exact.significand, exact.exponent);
}
