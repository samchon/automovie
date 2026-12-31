import type { IAutoMoviePartSpace } from "@automovie/interface";

import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";

export function declareTrackedRideSpace(
  { id, ways, cars, platforms }: AutoMovieEnvironmentTrack.ITrackedRide,
): IAutoMoviePartSpace {
  const moving = AutoMovieEnvironmentFixture.placementSet({
    pieces: cars.map(({ name, part, way, rest, site, location }) => ({
      name, part,
      along: { way, rest, ...(site === undefined ? {} : { site }) },
      ...(location === undefined ? {} : { location }),
    })),
  });
  return {
    ...AutoMovieEnvironmentSpace.compose({ id, places: [...moving, ...platforms] }),
    ways,
  };
}
