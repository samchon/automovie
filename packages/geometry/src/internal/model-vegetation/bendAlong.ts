import type { IAutoMovieVector3 } from "@automovie/interface";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * Bend a body that stands along `+Y` about X, so that its axis up to a height keeps
 * its length on a circular arc and turns by this angle, radians, toward `-Z`.
 */
export function bendAlong(
  { x, y, z }: IAutoMovieVector3,
  height: number,
  arc: number,
): IAutoMovieVector3 {
  const turn: number = arc * (y / height);
  if (!turn) return { x, y, z };
  const sin: number = sinBinary64(turn);
  return {
    x,
    y: y * (sin / turn) + sin * z,
    // The half angle keeps the deflection of a nearly straight axis.
    z: -y * (2 * sinBinary64(turn / 2) ** 2 / turn) + cosBinary64(turn) * z,
  };
}
