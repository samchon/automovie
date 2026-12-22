import { AutoMovieGeometryBinary64Operations as Binary } from "@automovie/geometry";

/**
 * Compute `origin + duration * (num / den)` with a single IEEE-754 rounding so
 * rational travel knots match `recordingSchedule`'s `roundDyadicQuotient` bit-for-bit.
 */
export function travelFilmTime(
  origin: number,
  duration: number,
  localOffset: number,
  fraction?: readonly [number, number],
): number {
  if (!fraction) return origin + localOffset;
  const [num, den] = fraction;
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den) || !(den > 0) ||
      !Number.isFinite(origin) || !Number.isFinite(duration))
    return origin + localOffset;
  const [a, b, unit] = Binary.finiteBinary64Grid([origin, duration, 1]);
  const n = BigInt(num);
  const d = BigInt(den);
  return Binary.roundDyadicQuotient(
    { significand: a * d + b * n, exponent: 0 },
    { significand: unit * d, exponent: 0 },
  );
}
