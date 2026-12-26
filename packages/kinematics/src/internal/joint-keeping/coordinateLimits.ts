import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedRig,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import { channelOf } from "./channelOf";
import { freedomOf } from "./freedomOf";

/**
 * Tell how fast a coordinate may change and how fast its rate may, as a report names them.
 *
 * @param body Id of the body.
 */
export function coordinateLimits(
  body: string,
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): ICoordinateLimits {
  const { of, axis, link, unit } = rig.coordinates[coordinate]!;
  const part: string = axis === null || rig.links[link]!.count === 1
    ? of
    : `${of}.${axis}`;
  const freedom: { readonly speed?: number; readonly acceleration?: number } | undefined =
    freedomOf(rig, coordinate) ?? channelOf(rig, coordinate);
  const limitOf = (
    field: "speed" | "acceleration",
    units: readonly [turn: AutoMovieStagingUnit, slide: AutoMovieStagingUnit],
  ): IAutoMovieStagingOpponentLimit | null => {
    const value: number | undefined = freedom?.[field];
    if (value === undefined) return null;
    return {
      type: "limit",
      body,
      part,
      field,
      limit: {
        value,
        unit: unit === "deg" ? units[0] : unit === "m" ? units[1] : "1",
      },
    };
  };
  return {
    speed: limitOf("speed", ["deg/s", "m/s"]),
    acceleration: limitOf("acceleration", ["deg/s2", "m/s2"]),
  };
}

/** The greatest rates of one coordinate, each `null` when its rig states none. */
interface ICoordinateLimits {
  readonly speed: IAutoMovieStagingOpponentLimit | null;
  readonly acceleration: IAutoMovieStagingOpponentLimit | null;
}
