import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";

/**
 * C1 cosine ease from `0` to `1` over `[0, 1]`: `0.5 * (1 - cos(pi * clamp(u, 0, 1)))`.
 *
 * Matches `google/GNM@786bc242b0c3` (Apache-2.0) `gnm/prediction/fitter/math.py:295-315`.
 *
 * @reference [GNM](https://github.com/google/GNM): the ease
 */
export function cosineEase(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return 0.5 * (1 - cosBinary64(Math.PI * u));
}
