import type { IAutoMovieVector3 } from "@automovie/interface";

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
  const sin: number = Math.sin(turn);
  return {
    x,
    y: y * (sin / turn) + sin * z,
    // The half angle keeps the deflection of a nearly straight axis.
    z: -y * (2 * Math.sin(turn / 2) ** 2 / turn) + Math.cos(turn) * z,
  };
}
