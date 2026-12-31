import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieIrradianceVolume,
  IAutoMovieVector3,
} from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";

type Axis = "x" | "y" | "z";
type Coordinate = (axis: Axis, index: number) => number;

/**
 * Keep the displacement of every lattice point within 1/200 of one pitch.
 *
 * Index < 2^32. For an origin within 2^43 pitches, multiplication and
 * addition together cost < (2^43 + 2^34) eps pitches per axis. Even three
 * such errors in quadrature fit. Subnormal sums of lattice units are exact.
 */
export function prepareProbeCoordinate(
  min: IAutoMovieVector3,
  spacing: number,
  counts: IAutoMovieIrradianceVolume.ICounts,
): Coordinate {
  const largest: number = Math.max(
    counts.x > 1 ? Math.abs(min.x) : 0,
    counts.y > 1 ? Math.abs(min.y) : 0,
    counts.z > 1 ? Math.abs(min.z) : 0,
  );
  // An overflowing ratio also needs exact translation.
  if (largest / spacing > powerOfTwo(43)) return exactCoordinates(min, spacing);
  return (axis: Axis, index: number): number => {
    const origin: number = min[axis];
    if (index === 0) return origin;
    const offset: number = index * spacing;
    // The offset alone can overflow even when the translated point fits.
    const value: number = offset === Infinity
      ? 2 * (origin * 0.5 + index * (spacing * 0.5))
      : origin + offset;
    if (value === Infinity)
      throw new RangeError("irradiance grid position exceeds binary64 range");
    return value;
  };
}

/** Round each translation once in common dyadic units and retain axis maxima. */
function exactCoordinates(min: IAutoMovieVector3, spacing: number): Coordinate {
  const pitch: IAutoMovieBinary64Dyadic = decomposeFiniteBinary64(spacing);
  const origins: Record<Axis, IAutoMovieBinary64Dyadic> = {
    x: decomposeFiniteBinary64(min.x),
    y: decomposeFiniteBinary64(min.y),
    z: decomposeFiniteBinary64(min.z),
  };
  let exponent: number = pitch.exponent;
  for (const origin of Object.values(origins))
    if (origin.significand !== 0n) exponent = Math.min(exponent, origin.exponent);
  const step: bigint = units(pitch);
  const square: bigint = step * step;
  const worst: Record<Axis, bigint> = { x: 0n, y: 0n, z: 0n };
  const one: IAutoMovieBinary64Dyadic = { significand: 1n, exponent: 0 };
  return (axis: Axis, index: number): number => {
    if (index === 0) return min[axis];
    const ideal: bigint = units(origins[axis]) + BigInt(index) * step;
    const magnitude: number = roundDyadicQuotient(
      { significand: ideal < 0n ? -ideal : ideal, exponent },
      one,
    );
    // A rounded coordinate outside binary64 cannot be converted back to units.
    if (magnitude === Infinity)
      throw new RangeError("irradiance grid position exceeds binary64 range");
    const value: number = ideal < 0n ? -magnitude : magnitude;
    const error: bigint = units(decomposeFiniteBinary64(value)) - ideal;
    const squared: bigint = error * error;
    if (squared > worst[axis]) {
      worst[axis] = squared;
      // On a Cartesian product the three maxima occur together at one node.
      if (40000n * (worst.x + worst.y + worst.z) > square)
        throw new RangeError("irradiance grid displacement exceeds 0.5% of its pitch");
    }
    return value;
  };

  function units(value: IAutoMovieBinary64Dyadic): bigint {
    return value.significand << BigInt(value.exponent - exponent);
  }
}
