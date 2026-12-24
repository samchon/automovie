import type { IAutoMovieResolvedRig, IAutoMovieTolerance } from "@automovie/interface";

/**
 * Greatest difference of two values of a coordinate that are one, in its own unit.
 *
 * @todo Call the rule of the package that solves poses, as soon as its root exports it. Two
 *   rules for one tolerance may part from each other.
 */
export function toleranceOf(
  { rig, coordinates }: IAutoMovieResolvedRig,
  number: number,
  { distance, angle, time }: IAutoMovieTolerance,
): number {
  const { of, link, unit, least, most } = coordinates[number]!;
  const stated: number | undefined = link < 0 ? rig.channels?.find(({ id }) => id === of)?.tolerance : undefined;
  if (stated !== undefined) return stated;
  if (unit === "m") return distance;
  if (unit === "deg") return angle;
  if (unit === "s") return time;
  return most - least < Infinity ? (most - least) / 1000 : 0;
}
