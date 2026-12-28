import type { IAutoMovieVector3 } from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations";

const SIN_COS: Float64Array = new Float64Array(2);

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
  writeSineCosine(turn / 2, SIN_COS, 0);
  const halfSin: number = SIN_COS[0]!;
  const halfCos: number = SIN_COS[1]!;
  const sin: number = 2 * halfSin * halfCos;
  const twoHalfSq: number = 2 * (halfSin * halfSin);
  const cos: number = 1 - twoHalfSq;
  return {
    sin,
    cos,
    x,
    y: y * (sin / turn) + sin * z,
    // The half angle keeps the deflection of a nearly straight axis.
    z: -y * (twoHalfSq / turn) + cos * z,
  };
}
