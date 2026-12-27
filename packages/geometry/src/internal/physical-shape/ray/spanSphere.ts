import type { IAutoMovieVector3 } from "@automovie/interface";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";

const MIN_UNSCALED: number = powerOfTwo(-511);
const MAX_UNSCALED: number = powerOfTwo(511);
const UP: number = powerOfTwo(600);
const DOWN: number = powerOfTwo(-600);

/**
 * Intersect a line with a sphere.
 *
 * The half chord comes from the line's own distance to the centre, so a start
 * far away loses no digits to the difference of two large squares.
 *
 * @param along The line's unit direction.
 */
export function spanSphere(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  radius: number,
): IPhysicalShapeRaySpan | undefined {
  const away: IAutoMovieVector3 = subtract(from, centre);
  const middle: number = -dot(away, along);
  const across: IAutoMovieVector3 = addScaled(away, along, middle);
  // Keep the squared radius in [2^-1022, 2^1022]. Moving smaller radii
  // up 600 places takes the least subnormal to 2^-474. Moving larger ones
  // down 600 takes the greatest finite radius below 2^424.
  const factor: number = radius < MIN_UNSCALED
    ? UP
    : radius > MAX_UNSCALED
      ? DOWN
      : 1;
  const offset: IAutoMovieVector3 = factor === 1
    ? across
    : scale(across, factor);
  const r: number = radius * factor;
  const perpendicular: number = dot(offset, offset);
  const squaredRadius: number = r * r;
  const square: number = squaredRadius - perpendicular;
  // Beyond twice the squared radius the gap exceeds a third of the sum.
  // Otherwise the sum below is at most 3 × 2^1022 and fits in binary64.
  if (square < -squaredRadius) return undefined;
  // A squared component, two additions and the subtraction can round a
  // miss to a tangent. The error bound only selects the exact calculation.
  let height: number;
  if (Math.abs(square) <= 4 * Number.EPSILON * (squaredRadius +
    perpendicular)) {
    const fraction = chordFraction(away, along, radius);
    if (fraction === undefined) return undefined;
    height = r * Math.sqrt(fraction);
  } else {
    if (square < 0) return undefined;
    height = Math.sqrt(square);
  }
  const half: number = height / factor;
  return {
    enter: middle - half,
    leave: middle + half,
    normal: scale(addScaled(offset, along, -height), 1 / r),
  };
}

/**
 * Squared half chord as a fraction of the squared radius. The perpendicular
 * distance is |away × along| / |along|. Both squares below have the same
 * grid factor, so their difference decides a miss before any rounding.
 */
function chordFraction(
  away: IAutoMovieVector3,
  along: IAutoMovieVector3,
  radius: number,
): number | undefined {
  const [x, y, z, a, b, c, r] = finiteBinary64Grid([
    away.x,
    away.y,
    away.z,
    along.x,
    along.y,
    along.z,
    radius,
  ]);
  const u = y! * c! - z! * b!;
  const v = z! * a! - x! * c!;
  const w = x! * b! - y! * a!;
  const total = r! * r! * (a! * a! + b! * b! + c! * c!);
  const part = total - (u * u + v * v + w * w);
  if (part < 0n) return undefined;
  if (part === 0n) return 0;
  return roundDyadicQuotient(
    { significand: part, exponent: 0 },
    { significand: total, exponent: 0 },
  );
}
