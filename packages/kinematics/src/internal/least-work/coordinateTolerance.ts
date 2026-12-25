import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

/**
 * Greatest difference of two values of a coordinate that are one, in its own unit.
 *
 * The staging states it for turns and lengths. A channel states its own, or it is a
 * thousandth of its range, and 0 without one.
 */
export function coordinateTolerance(
  { rig, coordinates }: IAutoMovieResolvedRig,
  number: number,
  { distance, angle, time }: IAutoMovieTolerance,
): number {
  const { of, link, unit, least, most } = coordinates[number]!;
  const stated: number | undefined = link < 0
    ? rig.channels?.find(({ id }): boolean => id === of)?.tolerance
    : undefined;
  if (stated !== undefined) return stated;
  if (unit === "m") return distance;
  if (unit === "deg") return angle;
  if (unit === "s") return time;
  return most - least < Infinity ? (most - least) / 1000 : 0;
}
