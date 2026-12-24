import type { IAutoMovieResolvedRig, IAutoMovieTolerance } from "@automovie/interface";

/**
 * Greatest difference of two values of a coordinate that counts as none, in its own unit.
 *
 * A channel may state its own. Metres, degrees and seconds have that of the staging, and any
 * other unit has a thousandth of the range of the coordinate, or 0 where nothing bounds it.
 */
export function coordinateTolerance(
  { rig, coordinates }: IAutoMovieResolvedRig,
  coordinate: number,
  { angle, distance, time }: IAutoMovieTolerance,
): number {
  const { least, link, most, of, unit } = coordinates[coordinate]!;
  const stated: number | undefined = link < 0 ? rig.channels?.find(({ id }) => id === of)?.tolerance : undefined;
  if (stated !== undefined) return stated;
  if (unit === "m") return distance;
  if (unit === "deg") return angle;
  if (unit === "s") return time;
  return most - least < Infinity ? (most - least) / 1000 : 0;
}
