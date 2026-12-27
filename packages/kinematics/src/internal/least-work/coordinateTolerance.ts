import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { channelOf } from "../joint-keeping/channelOf";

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
  rig: IAutoMovieResolvedRig,
  number: number,
  { distance, angle, time }: IAutoMovieTolerance,
): number {
  const { unit, least, most } = rig.coordinates[number]!;
  const stated: number | undefined = channelOf(rig, number)?.tolerance;
  if (stated !== undefined) return stated;
  if (unit === "m") return distance;
  if (unit === "deg") return angle;
  if (unit === "s") return time;
  const width = most - least;
  if (width < Infinity) return width * DEFAULT_CHANNEL_SHARE;
  if (most === Infinity || least === -Infinity) return 0;
  return most * DEFAULT_CHANNEL_SHARE - least * DEFAULT_CHANNEL_SHARE;
}
