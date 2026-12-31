import type { IAutoMovieBinary64Dyadic, IAutoMovieVector3 } from "@automovie/interface";

import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { streamFlight } from "./streamFlight";
import { streamProduct } from "./streamProduct";

interface IStreamSegments {
  readonly flight: ReturnType<typeof streamFlight>;
  readonly count: number;
  readonly transverse?: IAutoMovieVector3;
}

/**
 * Find the fewest even steps of time whose chords stay within a distance of the thrown curve.
 *
 * @param tolerance Metres. Absent, the share `relative` of the fall counts instead.
 * @param usual Most steps for a relative tolerance, which gives way to it.
 * @param most Most steps for a tolerance in metres. One that needs more is refused.
 */
export function streamSegments(
  vx: number, vy: number, vz: number,
  gx: number, gy: number, gz: number,
  falls: number, tolerance: number | undefined,
  relative: number, usual: number, most: number,
): IStreamSegments {
  const fixed: boolean = tolerance !== undefined && tolerance > 0 && tolerance !== Infinity;
  const limit: number = fixed ? most : usual;
  const perpendicular: boolean = (vx === 0 || gx === 0) &&
    (vy === 0 || gy === 0) && (vz === 0 || gz === 0);
  const vertical = perpendicular ? streamFlight(gx, gy, gz, falls, 0n, 0) : undefined;
  if (vertical !== undefined) {
    const flight = vertical;
    if (!fixed) return {
      flight, count: tolerance === Infinity ? 1 : Math.ceil(0.5 / Math.sqrt(relative)),
    };
    const estimate: number = Math.ceil(0.5 * Math.sqrt(falls / tolerance!));
    if (estimate >= 1 && estimate <= limit &&
        falls < 4 * estimate * estimate * tolerance! &&
        falls > 4 * (estimate - 1) * (estimate - 1) * tolerance!)
      return { flight, count: estimate };
  }
  const fall = decomposeFiniteBinary64(falls);
  const error = decomposeFiniteBinary64(fixed ? tolerance! : relative);
  const unit = fixed ? error : {
    significand: error.significand * fall.significand,
    exponent: error.exponent + fall.exponent,
  };
  const gravity = perpendicular ? [] : [gx, gy, gz].map(decomposeFiniteBinary64);
  const speed = perpendicular ? [] : [vx, vy, vz].map(decomposeFiniteBinary64);
  let exponent: number = Math.min(fall.exponent, unit.exponent);
  for (const value of [...gravity, ...speed])
    if (value.significand !== 0n) exponent = Math.min(exponent, value.exponent);
  function integer(value: IAutoMovieBinary64Dyadic): bigint {
    return value.significand << BigInt(value.exponent - exponent);
  }
  const f: bigint = integer(fall);
  const step: bigint = 4n * integer(unit);
  let g: bigint = 0n;
  let q: bigint = 0n;
  for (let i: number = 0; i < gravity.length; ++i) {
    const component: bigint = integer(gravity[i]!);
    g += component * component;
    q += component * integer(speed[i]!);
  }
  const flight = vertical ?? streamFlight(gx, gy, gz, falls, q, 2 * exponent);
  const { pull, gravityPower, time, timePower, fallPower } = flight;
  const errorPower: number = fixed ? 0 : fallPower;
  const drop: number = streamProduct(
    pull, 0.5 * time * time, gravityPower + 2 * timePower - errorPower,
  );
  const estimate: number = Math.ceil(0.5 * Math.sqrt(
    drop / (fixed ? tolerance! : flight.fall * relative),
  ));
  const cube: bigint = g * g * g;
  const fourth: bigint = 4n * q * q * q * q;
  function fits(n: number): boolean {
    // At the largest allowed duration the gravity displacement is A = 4 n² e.
    // Compare F - A to (v·g) sqrt(2A) / (g·g)^(3/4), preserving both signs.
    const a: bigint = BigInt(n * n) * step;
    const r: bigint = f - a;
    if (q === 0n) return r <= 0n;
    if (r <= 0n && q > 0n) return true;
    if (r >= 0n && q < 0n) return false;
    const lhs: bigint = r * r * r * r * cube;
    const rhs: bigint = a * a * fourth;
    return q > 0n ? lhs <= rhs : lhs >= rhs;
  }
  let low: number = 1;
  let high: number = limit;
  if (tolerance === Infinity) high = 1;
  let probe: number = estimate >= 1 && estimate < limit ? estimate : limit - 1;
  while (low < high) {
    if (fits(probe)) high = probe;
    else low = probe + 1;
    if (low === high) break;
    if (probe === estimate && high === probe) probe = high - 1;
    else probe = (low + high) >> 1;
  }
  // The search takes the limit for granted, which only a relative tolerance does.
  if (fixed && high === limit && !fits(limit))
    throw new RangeError(`A chord error of ${tolerance} m needs more than ${limit} chords.`);
  if (q >= 0n) return { flight, count: high };
  // Subtract the parallel velocity before rounding. A small remainder is
  // multiplied by the entire flight time on the return to the launch height.
  function transverse(i: number): number {
    const component: bigint = integer(speed[i]!);
    const direction: bigint = integer(gravity[i]!);
    if (direction === 0n) return i === 0 ? vx : i === 1 ? vy : vz;
    const numerator: bigint = component * g - direction * q;
    if (numerator === 0n) return 0;
    const magnitude: number = roundDyadicQuotient(
      { significand: numerator < 0n ? -numerator : numerator, exponent },
      { significand: g, exponent: 0 },
    );
    return numerator < 0n ? -magnitude : magnitude;
  }
  return { flight, count: high, transverse: { x: transverse(0), y: transverse(1), z: transverse(2) } };
}
