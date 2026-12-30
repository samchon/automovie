import { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import type { AutoMovieEnvironmentRide } from "../../templates/ride/AutoMovieEnvironmentRide";
import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import { RIDE_PLATFORM } from "./RIDE_PLATFORM";
import { shareModels } from "../shareModels";

/**
 * A tracked ride of one car or a train of them: a carrier on a path with two rails
 * under it and a platform at every stop.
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
}: AutoMovieEnvironmentRide.ITrack): IAutoMovieEnvironmentCarrier {
  const cars: readonly AutoMovieEnvironmentRide.ITrainCar[] = [
    { id, model: car, boarding, rest, stops },
    ...train,
  ];
  const share: (
    model: IAutoMovieEnvironmentModelSource,
  ) => IAutoMovieEnvironmentModelSource = shareModels();
  const { length, width: depth, thickness } = platform;
  const gap = platform.gap ?? RIDE_PLATFORM.gap;
  const face = platform.finish ?? RIDE_PLATFORM.finish;
  return {
    type: "carrier",
    way: path,
    sections: [AutoMovieEnvironmentTrack.section(rail)],
    cars: cars.map((each) => ({
      id: each.id,
      model: share(each.model),
      rest: each.rest,
    })),
    stops: cars.flatMap((carried) => {
      if (carried.stops === undefined) return [];
      return Object.entries(carried.stops).map(
        ([station, at]): IAutoMovieEnvironmentCarrierStop => ({
          id: station,
          car: carried.id,
          at,
          site: carried.boarding,
          gap,
          landing: { length, depth, thickness, finish: face },
        }),
      );
    }),
  };
}
