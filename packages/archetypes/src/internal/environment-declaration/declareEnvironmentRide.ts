import type {
  IAutoMovieEnvironmentModelSource,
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
  const declared = new Set<IAutoMovieEnvironmentModelSource>();
  /** The ride declares a model that several of its cars have once. */
  const once = (
    model: IAutoMovieEnvironmentModelSource,
  ): IAutoMovieEnvironmentModelSource => {
    if (model.type === "reference" || !declared.has(model)) {
      declared.add(model);
      return model;
    }
    return {
      type: "reference",
      target: model.type,
      id: model.id,
      location: model.location,
    };
  };
  return {
    type: "ride",
    path,
    rail: { ...RIDE_RAIL, ...rail },
    cars: cars.map((each) => ({
      id: each.id,
      model: once(each.model),
      ...(each.boarding === undefined ? {} : { boarding: each.boarding }),
      rest: each.rest,
    })),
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
