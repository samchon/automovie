import type { IAutoMovieVector3 } from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import type { ISurfaceWay } from "./ISurfaceWay";

/**
 * Sine of the widest angle of a triangle below which its face counts with its edges. The plane of such a
 * triangle is known too badly, and its face is nearer to its edges than this share of a side. Both errors
 * are of one size at the square root of the rounding.
 */
const FLAT: number = powerOfTwo(-26);

/**
 * List the face, the edges and the corners of a triangle as a point on a straight way sees them.
 *
 * What cannot hold the nearest place at any share of the way, or of any place beside it, is left out. A
 * corner always can, because nothing of the triangle is farther than its corner. A place beside the way
 * lies beyond a side of a face or an end of an edge by no more than it lies beside the way.
 *
 * Each error counts the roundings of 2^-53 behind a vector: 8 for a corner, 64 for an edge, whose direction
 * enters twice, and 128 for a face, divided by the sine at the corner from which its normal comes. That is
 * the corner opposite the longest side, so the sine is small only where all angles are near 0 or a half turn.
 *
 * @param corners Nine numbers, in the frame of the way.
 */
export function listSurfaceCarriers(
  corners: readonly number[],
  { begin, step, error, beside, unit }: ISurfaceWay,
): readonly ISurfaceCarrier[] {
  const places: readonly IAutoMovieVector3[] = [0, 3, 6].map(
    (at) => ({ x: corners[at]!, y: corners[at + 1]!, z: corners[at + 2]! }),
  );
  /** From each corner to the begin of the way. */
  const away: readonly IAutoMovieVector3[] = places.map((place) => subtract(begin, place));
  const sides: readonly IAutoMovieVector3[] = places.map((place, side) => subtract(places[(side + 1) % 3]!, place));
  const sizes: readonly number[] = sides.map(length);
  const ways: readonly IAutoMovieVector3[] = sides.map((side, k) => scale(side, 1 / sizes[k]!));
  const longest: number = sizes.indexOf(Math.max(...sizes));
  const [before, after]: readonly [number, number] = [(longest + 1) % 3, (longest + 2) % 3];
  const facing: IAutoMovieVector3 = cross(ways[before]!, ways[after]!);
  const sine: number = length(facing);
  const isFlat: boolean = !(sine >= FLAT);
  const reach: number = Math.max(...away.map(length)) + length(step);
  /** Metres after a number of roundings. */
  const off = (roundings: number): number =>
    error + (roundings / 2) * (Number.EPSILON * reach + Number.MIN_VALUE);
  // A place on a flat face lies this near to its longest side.
  const depth: number = isFlat ? 2 * sine * Math.min(...sizes) + off(64) : 0;
  const listed: ISurfaceCarrier[] = [];

  if (!isFlat) {
    const normal: IAutoMovieVector3 = scale(facing, 1 / sine);
    const miss: number = off(128 / sine);
    const limits: readonly ILimit[] = ways.map((side, k): ILimit => {
      const outward: IAutoMovieVector3 = cross(side, normal);
      return [dot(away[k]!, outward) - miss, dot(step, outward)];
    });
    list(scale(normal, dot(away[after]!, normal)), scale(normal, dot(step, normal)), miss, limits, corners);
  }
  for (let side: number = 0; side < 3; ++side) {
    const way: IAutoMovieVector3 = ways[side]!;
    const miss: number = off(64) + depth;
    const [at, pace]: readonly [number, number] = [dot(away[side]!, way), dot(step, way)];
    const limits: readonly ILimit[] = [[-at - miss, -pace], [at - sizes[side]! - miss, pace]];
    const next: number = 3 * ((side + 1) % 3);
    list(addScaled(away[side]!, way, -at), addScaled(step, way, -pace), miss, limits, [
      ...corners.slice(3 * side, 3 * side + 3), ...corners.slice(next, next + 3),
    ]);
  }
  for (let corner: number = 0; corner < 3; ++corner)
    list(away[corner]!, step, off(8) + depth, [], corners.slice(3 * corner, 3 * corner + 3));
  return listed;

  function list(
    start: IAutoMovieVector3,
    along: IAutoMovieVector3,
    miss: number,
    limits: readonly ILimit[],
    own: readonly number[],
  ): void {
    const wide: [number, number] = spanWithin(limits, beside);
    if (wide[0] > wide[1]) return;
    const [from, to]: [number, number] = beside === 0 ? wide : spanWithin(limits, 0);
    listed.push({
      start: scale(start, 1 / unit), along: scale(along, 1 / unit), error: miss / unit, from, to, wide, corners: own,
    });
  }
}

/** Metres that a place lies beyond a side at the begin, and by how much that grows over the whole way. */
type ILimit = readonly [value: number, slope: number];

/** Find the shares at which a place is beyond no side by more than a length. The first is greater than the last where there are none. */
function spanWithin(limits: readonly ILimit[], beside: number): [number, number] {
  const span: [number, number] = [0, 1];
  for (const [value, slope] of limits) keepBelow(span, value - beside, slope);
  return span;
}

/** Keep the shares of a span at which `value + share * slope` is not above 0, rounded outward. */
function keepBelow(span: [number, number], value: number, slope: number): void {
  if (slope === 0) {
    if (value > 0) span[1] = -Infinity;
    return;
  }
  // The sign of a quotient is exact, so only its size needs room.
  const share: number = -value / slope;
  if (slope > 0) span[1] = Math.min(span[1], share * (1 + 4 * Number.EPSILON));
  else span[0] = Math.max(span[0], share * (1 - 4 * Number.EPSILON));
}
