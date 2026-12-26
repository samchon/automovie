import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

/**
 * Dimensionless full-scale share (`1e-3`, i.e. 0.1% of `[least, most]`) used when a unitless
 * channel states a finite range without an explicit tolerance; scales proportionally across any
 * channel range and never introduces a fixed metre or radian margin.
 */
const DEFAULT_CHANNEL_SHARE: number = 1 / 1000;

/**
 * Greatest difference of two values of a coordinate that are one, in its own unit.
 *
 * The staging states it for turns and lengths. A channel states its own, or takes
 * `DEFAULT_CHANNEL_SHARE` of its finite range, and 0 without one.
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
  return most - least < Infinity ? (most - least) * DEFAULT_CHANNEL_SHARE : 0;
}
