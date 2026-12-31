import type { IAutoMovieVector3 } from "@automovie/interface";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { integerSqrt } from "../../exact-polynomials/motionKeyFraction/integerSqrt";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import type { IRayLine } from "./IRayLine";
import { missesBall } from "./missesBall";
import { roundRayRoot } from "./roundRayRoot";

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
 * @param line The same line where its frame turned it. It replaces `from` and `along`.
 */
export function spanSphere(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  radius: number,
  reach: number = Infinity,
  refine: boolean = false,
  line?: IRayLine,
): IPhysicalShapeRaySpan | undefined {
  if (line)
    return line.near && missesBall(line.near, centre, radius)
      ? undefined
      : exactSpan(from, along, centre, radius, reach, line.grid());
  if (refine) return exactSpan(from, along, centre, radius, reach);
  const away: IAutoMovieVector3 = subtract(from, centre);
  const speed: number = dot(along, along);
  const middle: number = -dot(away, along) / speed;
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
  // Allow the centre subtraction, two three-term dots, division and
  // reconstruction of the projection. Each coordinate contributes to
  // three products. Bound their combined error before squaring a miss.
  const error: number = 32 * (Number.EPSILON * Math.max(
    Math.abs(from.x), Math.abs(from.y), Math.abs(from.z),
    Math.abs(centre.x), Math.abs(centre.y), Math.abs(centre.z), radius,
  ) + Number.MIN_VALUE);
  // A distant projection can overflow before its perpendicular is formed.
  if (error >= radius || Math.abs(middle) === Infinity)
    return exactSpan(from, along, centre, radius, reach);
  const perpendicular: number = dot(offset, offset);
  const squaredRadius: number = r * r;
  const square: number = squaredRadius - perpendicular;
  // Beyond twice the radius even the projection error cannot reach the disk.
  // Nearer the rim, |d² - r²| <= (d + r) times the distance error.
  if (Math.abs(square) / r <= 8 * (error * factor))
    return exactSpan(from, along, centre, radius, reach);
  if (square < 0) return undefined;
  const height: number = Math.sqrt(square / speed);
  const half: number = height / factor;
  const enter: number = middle - half;
  const leave: number = middle + half;
  // Rationalizing the difference of two square roots gives this bound
  // on the two ends of the line interval.
  const uncertainty: number = error * (2 + 8 * (r / height));
  if (Math.min(Math.abs(enter), Math.abs(leave), Math.abs(enter - reach)) <= uncertainty)
    return exactSpan(from, along, centre, radius, reach);
  if (enter > reach) return undefined;
  return {
    enter,
    leave,
    error: uncertainty,
    normal: scale(addScaled(offset, along, -height), 1 / r),
  };
}

/** Resolve a grazing line, a cancelled projection or a cutoff on the local input grid. */
function exactSpan(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  radius: number,
  reach: number,
  line?: readonly bigint[],
): IPhysicalShapeRaySpan | undefined {
  const g: bigint[] = line
    ? finiteBinary64Grid([0, 0, 0, centre.x, centre.y, centre.z, 0, 0, 0, radius, 1, reach === Infinity ? 0 : reach])
    : finiteBinary64Grid([
        from.x, from.y, from.z, centre.x, centre.y, centre.z,
        along.x, along.y, along.z, radius, 1, reach === Infinity ? 0 : reach,
      ]);
  if (line) {
    for (let i: number = 0; i < 3; ++i) {
      g[i] = line[i]! * g[10]!;
      g[3 + i] = g[3 + i]! * line[6]!;
      g[6 + i] = line[3 + i]! * g[10]!;
    }
    g[9] = g[9]! * line[6]!;
  }
  const x: bigint = g[0]! - g[3]!;
  const y: bigint = g[1]! - g[4]!;
  const z: bigint = g[2]! - g[5]!;
  const a: bigint = g[6]!, b: bigint = g[7]!, c: bigint = g[8]!;
  const r: bigint = g[9]!, unit: bigint = g[10]!;
  const speed: bigint = a * a + b * b + c * c;
  const centreTime: bigint = -(x * a + y * b + z * c);
  const constant: bigint = x * x + y * y + z * z - r * r;
  const disc: bigint = centreTime * centreTime - speed * constant;
  if (disc < 0n) return undefined;
  if (reach !== Infinity) {
    const excess: bigint = centreTime * unit - g[11]! * speed;
    if (excess > 0n && excess * excess > disc * unit * unit) return undefined;
  }

  const entry = { interior: true, squared: disc, radius: -centreTime, denominator: speed, scale: 0 };
  const enter: number = roundRayRoot(entry);
  const leave: number = roundRayRoot({ ...entry, interior: false });
  let normal: IAutoMovieVector3 | undefined;
  return {
    enter,
    leave,
    entry,
    get normal(): IAutoMovieVector3 {
      return (normal ??= outward());
    },
    ...(leave === 0 && centreTime < 0n && constant > 0n && { behind: true }),
  };

  /** The normal takes a root of its own, which a reader of the distance alone never needs. */
  function outward(): IAutoMovieVector3 {
    // Keep 64 significant bits of the root for the unit normal.
    const bits: bigint = BigInt(Math.max(0, 64 - Math.ceil(disc.toString(2).length / 2)));
    const root: bigint = integerSqrt(disc << (2n * bits));
    const turned = (position: bigint, direction: bigint): number => {
      const projection: bigint = position * speed + direction * centreTime;
      return roundMotionKeyFraction({
        numerator: (projection << bits) - direction * root,
        denominator: (speed * r) << bits,
      });
    };
    return { x: turned(x, a), y: turned(y, b), z: turned(z, c) };
  }
}
