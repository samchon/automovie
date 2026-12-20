import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import type { CanonicalDyadic } from "./CanonicalDyadic";
import { normalizeDyadic } from "./normalizeDyadic";

export function decodeDyadic(value: number): CanonicalDyadic {
  const exact: IAutoMovieBinary64Dyadic =
    AutoMovieGeometryMath.decomposeFiniteBinary64(value);
  return normalizeDyadic(exact.significand, exact.exponent);
}
