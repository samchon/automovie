import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * Bend a body that stands along `+Y` about X, so that its axis up to a height keeps
 * its length on a circular arc and turns by this angle, radians, toward `-Z`.
 * The same turn carries the normal at the point.
 */
export function bendAlong(
  { x, y, z }: IAutoMovieVector3,
  height: number,
  arc: number,
): IAutoMovieVector3 & { sin: number; cos: number } {
  const turn: number = arc * (y / height);
  if (!turn) return { x, y, z, sin: turn, cos: 1 };
  const sin: number = sinBinary64(turn);
  const cos: number = cosBinary64(turn);
  const half: number = sinBinary64(turn / 2);
  return {
    sin,
    cos,
    x,
    y: y * (sin / turn) + sin * z,
    // The half angle keeps the deflection of a nearly straight axis.
    z: -y * (2 * (half * half) / turn) + cos * z,
  };
}
