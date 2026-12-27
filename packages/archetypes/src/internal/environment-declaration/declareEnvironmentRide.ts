import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { RIDE_PLATFORM } from "./RIDE_PLATFORM";
import { RIDE_RAIL } from "./RIDE_RAIL";
import { shareModels } from "./shareModels";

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
}: AutoMovieArchetypeEnvironmentRide.ITrack): IAutoMovieEnvironmentCarrier {
  const cars: readonly AutoMovieArchetypeEnvironmentRide.ITrainCar[] = [
    { id, model: car, boarding, rest, stops },
    ...train,
  ];
  const share: (
    model: IAutoMovieEnvironmentModelSource,
  ) => IAutoMovieEnvironmentModelSource = shareModels();
  const { gauge, width, height, segments, finish } = { ...RIDE_RAIL, ...rail };
  const { length, width: depth, thickness, gap, finish: face } = {
    ...RIDE_PLATFORM,
    ...platform,
  };
  return {
    type: "carrier",
    way: path,
    sections: [
      {
        id: "track",
        outlines: [-gauge / 2, gauge / 2].map(
          (x): readonly IAutoMovieVector2[] => [
            { x: x - width / 2, y: -height },
            { x: x + width / 2, y: -height },
            { x: x + width / 2, y: 0 },
            { x: x - width / 2, y: 0 },
          ],
        ),
        segments,
        finish,
      },
    ],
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
