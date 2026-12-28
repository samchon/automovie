import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import { addScaled, cross, dot } from "../vectors/vector3";

/** Degrees about an axis that turn the way to a place onto a chord, both seen along the axis. */
export function turnOntoChord(
  way: IAutoMovieVector3,
  chord: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): number {
  const square = (one: IAutoMovieVector3): IAutoMovieVector3 =>
    addScaled(one, axis, -dot(one, axis));
  const now: IAutoMovieVector3 = square(way);
  const rest: IAutoMovieVector3 = square(chord);
  return atan2Binary64(dot(axis, cross(now, rest)), dot(now, rest)) *
    (180 /
    Math.PI);
}
