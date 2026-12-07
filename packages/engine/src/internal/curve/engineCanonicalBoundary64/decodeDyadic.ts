import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import type { CanonicalDyadic } from "./CanonicalDyadic";
import { normalizeDyadic } from "./normalizeDyadic";

export function decodeDyadic(value: number): CanonicalDyadic {
  const exact: IAutoMovieBinary64Dyadic =
    AutoMovieEngineMath.decomposeFiniteBinary64(value);
  return normalizeDyadic(exact.significand, exact.exponent);
}
