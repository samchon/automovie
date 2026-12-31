import type { IAutoMovieVector3 } from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import { nearestOnCarrier } from "./nearestOnCarrier";
import { squareOfCarrier } from "./squareOfCarrier";

/**
 * Bound the angle between the normal of the begin and the vector of a feature between two shares.
 *
 * The vector `w + t v` turns in one plane. Its cosine to `r` stands still where
 * `(r·v)(w·w) - (r·w)(w·v) + t ((r·v)(w·v) - (r·w)(v·v)) = 0`, so the angle is greatest at an end or there.
 *
 * A place `h` beside the way changes the vector by at most `h`. That of a face keeps its direction, and
 * that of an edge or a corner turns by at most the arc sine of `h` over its length.
 *
 * All vectors within `h` of the way lie in the hull of those within `h` of its ends. A cone around `r` that opens by no
 * more than a right angle to each side is convex, so it holds them all where it holds both ends. A wider one is not, and
 * the greatest angle then goes with the greatest arc sine.
 *
 * @param beside That length `h` in units of the way.
 */
export function leanOfCarrier(
  one: ISurfaceCarrier,
  begin: ISurfaceCarrier,
  from: number,
  to: number,
  beside: number,
): number {
  const near: number = nearestOnCarrier(one, from, to);
  if (near <= 8 * one.error + beside) return Math.PI;
  const vectorAt = (share: number): IAutoMovieVector3 => addScaled(one.start, one.along, share);
  const angleAt = (share: number): number => {
    const vector: IAutoMovieVector3 = vectorAt(share);
    return atan2Binary64(length(cross(begin.start, vector)), dot(begin.start, vector));
  };
  const sway = (distance: number): number => beside === 0 || one.corners.length === 9
    ? 0
    : asinBinary64(beside / distance) * (1 + 8 * Number.EPSILON);
  // An arc is at most pi / 2 of its sine, and a place beside a feature adds two errors to its own.
  const off: number = 5 * one.error / (near - beside) + 2 * begin.error / length(begin.start) + 16 * Number.EPSILON;
  const ends: number = Math.max(...[from, to].map((share) => angleAt(share) + sway(length(vectorAt(share))))) + off;
  if (ends <= Math.PI / 2) return ends;

  const [square, half, constant] = squareOfCarrier(one);
  const pace: number = dot(begin.start, one.along);
  const facing: number = dot(begin.start, one.start);
  const still: number = (facing * half - pace * constant) / (pace * half - facing * square);
  const shares: readonly number[] = still > from && still < to ? [from, still, to] : [from, to];
  return Math.min(Math.PI, Math.max(...shares.map(angleAt)) + sway(near) + off);
}
