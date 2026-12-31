import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";

export function carriedDepth(compliance: number, load: number, spacing: number): number {
  if (load === 0 || compliance === 0) return 0;
  const volume: number = compliance * load;
  const area: number = spacing * spacing;
  // Products can leave the normal range even when their quotient is representable.
  const least: number = Number.MIN_VALUE / Number.EPSILON;
  if (volume >= least && volume < Infinity && area >= least && area < Infinity)
    return volume / area;
  const c = decomposeFiniteBinary64(compliance);
  const f = decomposeFiniteBinary64(load);
  const s = decomposeFiniteBinary64(spacing);
  return roundDyadicQuotient(
    { significand: c.significand * f.significand, exponent: c.exponent + f.exponent },
    { significand: s.significand * s.significand, exponent: 2 * s.exponent },
  );
}
