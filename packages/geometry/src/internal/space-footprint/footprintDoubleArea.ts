import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { footprintAreaUnits } from "./footprintAreaUnits";

/** How many times its error bound a rounded sum must reach to stand for the area. */
const CLEAR: number = 1048576;

/**
 * Signed twice-area of a ring, positive from x toward the second axis.
 *
 * Its sign is exact, and it is 0 only for a ring that bounds no net area. Its
 * magnitude misses by at most one part in 1048576. The products of a small ring
 * far from the origin cancel, so such a ring is summed exactly.
 */
export function footprintDoubleArea<Key extends "y" | "z">(
  points: readonly Readonly<Record<"x" | Key, number>>[],
  second: Key,
): number {
  if (points.length < 3) return 0;
  let area: number = 0;
  let magnitude: number = 0;
  for (let index: number = 0; index < points.length; ++index) {
    const a = points[index]!;
    const b = points[(index + 1) % points.length]!;
    const left: number = a.x * b[second];
    const right: number = b.x * a[second];
    magnitude += Math.abs(left) + Math.abs(right);
    if (magnitude === Infinity) break;
    area += left - right;
  }
  const error: number = (points.length + 2) *
    (Number.EPSILON * magnitude + Number.MIN_VALUE);
  if (Math.abs(area) > CLEAR * error) return area;
  const sum: bigint = footprintAreaUnits(points, second);
  if (sum === 0n) return 0;
  const magnitudeExact: number = roundDyadicQuotient(
    { significand: sum < 0n ? -sum : sum, exponent: -2148 },
    { significand: 1n, exponent: 0 },
  );
  // Coverage and winding distinguish a nonzero region from a collapsed
  // ring even when its area rounds below the least positive binary64.
  const signedMagnitude: number = Math.max(Number.MIN_VALUE, magnitudeExact);
  return sum < 0n ? -signedMagnitude : signedMagnitude;
}
