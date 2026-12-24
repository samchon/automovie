import type {
  IAutoMovieEnvironmentRide,
  IAutoMovieEnvironmentStation,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { RIDE_PLATFORM } from "./RIDE_PLATFORM";
import { RIDE_RAIL } from "./RIDE_RAIL";

/**
 * A tracked ride of one car or a train of them, as a declaration for the
 * environment compiler.
 *
 * @param input Path, cars, rest distances, stops, rails and platforms.
 */
export function declareEnvironmentRide({
  path,
  id = "carrier",
  car,
  boarding,
  rest,
  stops,
  train = [],
  rail,
  platform,
}: AutoMovieArchetypeEnvironmentRide.ITrack): IAutoMovieEnvironmentRide {
  const cars = [{ id, model: car, boarding, rest, stops }, ...train];
  return {
    type: "ride",
    path,
    rail: { ...RIDE_RAIL, ...rail },
    cars: cars.map(({ stops: _, ...carried }) => carried),
    stations: cars.flatMap((carried) =>
      Object.entries(carried.stops ?? {}).map(
        ([station, at]): IAutoMovieEnvironmentStation => ({
          id: station,
          car: carried.id,
          at,
          ...RIDE_PLATFORM,
          ...platform,
        }),
      ),
    ),
  };
}
