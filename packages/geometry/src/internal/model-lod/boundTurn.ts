import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { cross } from "../vectors/tuple3/cross";
import { dot } from "../vectors/tuple3/dot";
import { unit } from "../vectors/tuple3/unit";

/** Covers the last few roundings of a bound, not the 1e-14 degrees or so of its products. */
const OUTWARD_SCALE: number = 1 + 8 * Number.EPSILON;

type IRow = readonly [number, number, number];

/**
 * Bound the angle between two directions that change linearly over a convex piece, in degrees.
 *
 * Neither has to have unit length. The least of three bounds holds. An angle that none of them
 * bounds counts as 180 degrees, and as infinite where a corner has no direction.
 *
 * @param here The first direction at each corner of the piece.
 * @param there The second direction at the same corners.
 */
export function boundTurn(here: readonly IRow[], there: readonly IRow[]): number {
  if ([...here, ...there].some((row: IRow): boolean => hypotBinary64(...row) === 0)) return Infinity;
  const total = (rows: readonly IRow[]): number =>
    rows.reduce((sum: number, row: IRow): number => sum + hypotBinary64(...row), 0);
  const scale: number = total(here) / total(there);
  return Math.min(
    180,
    boundByGap(here, there, scale),
    boundByLean(here, there, scale),
    boundByLean(there, here, 1 / scale),
  );
}

/**
 * Bound the angle by the distance between the two directions.
 *
 * The second is scaled to the length of the first, which turns nothing. The sine of the angle
 * is then at most that distance over the length of the first. The distance is greatest at a
 * corner, and the length is at least the least share along the mean direction. This serves
 * directions that turn far over the piece, but together.
 */
function boundByGap(here: readonly IRow[], there: readonly IRow[], scale: number): number {
  const mean: IRow | null = unit(sumOf(here));
  if (mean === null) return Infinity;
  let least: number = Infinity;
  let gap: number = 0;
  for (const [i, row] of here.entries()) {
    least = Math.min(least, dot(row, mean));
    gap = Math.max(gap, hypotBinary64(...differenceOf(row, there[i]!, scale)));
  }
  if (least <= gap) return Infinity;
  return atan2Binary64(gap, Math.sqrt((least - gap) * (least + gap))) * RAD2DEG * OUTWARD_SCALE;
}

/**
 * Bound the angle by the share of the first direction across the second.
 *
 * Let c be the unit mean of the second direction b, and B its greatest angle to c at a corner.
 * The cone of B about c is convex, so b stays in it. With d = a - scale * b, the part of `a`
 * across b is that of d. It is at most the part of d across c and |d| sin B more, because the two
 * projections differ by the sine of the angle between b and c. The part of `a` along b is at
 * least its part along c times cos B, less its part across c times sin B. |d| and the last part
 * are greatest at a corner. The first length is then convex over the piece and the second
 * linear, so their greatest quotient, the tangent, lies at a corner as well.
 *
 * Where b is constant, this is the greatest angle itself.
 */
function boundByLean(here: readonly IRow[], there: readonly IRow[], scale: number): number {
  const mean: IRow | null = unit(sumOf(there));
  if (mean === null) return Infinity;
  const gaps: readonly IRow[] = here.map((row: IRow, i: number): IRow => differenceOf(row, there[i]!, scale));
  const across = (row: IRow): number => hypotBinary64(...cross(mean, row));
  let cosine: number = 1;
  let sine: number = 0;
  let gap: number = 0;
  let aside: number = 0;
  for (const [i, row] of here.entries()) {
    const other: IRow = there[i]!;
    const length: number = hypotBinary64(...other);
    cosine = Math.min(cosine, dot(other, mean) / length);
    sine = Math.max(sine, across(other) / length);
    gap = Math.max(gap, hypotBinary64(...gaps[i]!));
    aside = Math.max(aside, across(row));
  }
  if (cosine <= 0) return Infinity;
  let angle: number = 0;
  for (const [i, row] of here.entries()) {
    const along: number = dot(row, mean) * cosine - aside * sine;
    if (along <= 0) return Infinity;
    angle = Math.max(angle, atan2Binary64(across(gaps[i]!) + gap * sine, along));
  }
  return angle * RAD2DEG * OUTWARD_SCALE;
}

function differenceOf(row: IRow, other: IRow, scale: number): IRow {
  return [row[0] - scale * other[0], row[1] - scale * other[1], row[2] - scale * other[2]];
}

function sumOf(rows: readonly IRow[]): IRow {
  const sum = (k: 0 | 1 | 2): number => rows.reduce((total: number, row: IRow): number => total + row[k], 0);
  return [sum(0), sum(1), sum(2)];
}
