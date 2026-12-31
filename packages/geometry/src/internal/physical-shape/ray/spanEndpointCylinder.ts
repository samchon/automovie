import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { integerSqrt } from "../../exact-polynomials/motionKeyFraction/integerSqrt";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { ISeparationGap } from "../../shape-separation/ISeparationGap";
import { compareSeparationGaps } from "../../shape-separation/compareSeparationGaps";
import { scale } from "../../vectors/vector3/scale";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { roundRayRoot } from "./roundRayRoot";

/** Clip against the original cap centres before rounding the winning entry. */
export function spanEndpointCylinder(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  radius: number,
  reach: number,
  grid?: readonly bigint[],
): IPhysicalShapeRaySpan | undefined {
  const g = grid ?? finiteBinary64Grid([
    a.x, a.y, a.z, b.x, b.y, b.z, from.x, from.y, from.z,
    along.x, along.y, along.z, radius, 1, reach === Infinity ? 0 : reach,
  ]);
  const x = g[3]! - g[0]!, y = g[4]! - g[1]!, z = g[5]! - g[2]!;
  const p = g[6]! - g[0]!, q = g[7]! - g[1]!, r = g[8]! - g[2]!;
  const u = g[9]!, v = g[10]!, w = g[11]!, rad = g[12]!;
  const length = x * x + y * y + z * z;
  const height = x * p + y * q + z * r;
  const climb = x * u + y * v + z * w;
  let entry: ISeparationGap | undefined;
  let exit: ISeparationGap | undefined;
  if (climb > 0n) {
    entry = fraction(-height, climb);
    exit = fraction(length - height, climb);
  } else if (climb < 0n) {
    entry = fraction(height - length, -climb);
    exit = fraction(height, -climb);
  } else if (height < 0n || height > length) return undefined;

  // Multiply the radial quadratic by the squared axis length. The
  // projection then needs neither a unit vector nor a rounded centre.
  const speed = length * (u * u + v * v + w * w) - climb * climb;
  const constant = length * (p * p + q * q + r * r - rad * rad) - height * height;
  const middle = height * climb - length * (p * u + q * v + r * w);
  const disc = middle * middle - speed * constant;
  if (disc < 0n || (speed === 0n && constant > 0n)) return undefined;
  let side = false;
  if (speed > 0n) {
    const last = { squared: disc, radius: -middle, denominator: speed, scale: 0 };
    const first = { ...last, interior: true };
    const order: number = entry ? compareSeparationGaps(first, entry) : 1;
    if (order > 0 || (grid && order === 0)) {
      side = true;
      entry = first;
    }
    if (!exit || compareSeparationGaps(last, exit) < 0) exit = last;
  }
  if (!entry || !exit || compareSeparationGaps(entry, exit) > 0 ||
      (reach !== Infinity && compareSeparationGaps(entry, fraction(g[14]!, g[13]!)) > 0))
    return undefined;
  const root = side ? integerSqrt(disc << 128n) : 0n;
  return {
    entry,
    enter: roundRayRoot(entry),
    leave: roundRayRoot(exit),
    behind: compareSeparationGaps(exit, fraction(0n, 1n)) < 0,
    normal: side
      ? { x: radial(p, u, x), y: radial(q, v, y), z: radial(r, w, z) }
      : scale(axis, climb > 0n ? -1 : 1),
  };

  function radial(position: bigint, direction: bigint, component: bigint): number {
    const offset = length * position - component * height;
    const rate = length * direction - component * climb;
    return roundMotionKeyFraction({
      numerator: ((offset * speed + rate * middle) << 64n) - rate * root,
      denominator: (length * speed * rad) << 64n,
    });
  }
}

function fraction(numerator: bigint, denominator: bigint): ISeparationGap {
  return { squared: 0n, radius: -numerator, denominator, scale: 0 };
}

