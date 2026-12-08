import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { HUMAN_BEARING_BINARY64_GRID_POWER } from "./HUMAN_BEARING_BINARY64_GRID_POWER";

/** Express one finite binary64 coefficient in units of its smallest subnormal. */
export function dyadicUnits(value: number): bigint {
  if (value === 0) return 0n;
  const { significand, exponent }: IAutoMovieBinary64Dyadic =
    AutoMovieEngineMath.decomposeFiniteBinary64(value);
  return significand << (HUMAN_BEARING_BINARY64_GRID_POWER + BigInt(exponent));
}
