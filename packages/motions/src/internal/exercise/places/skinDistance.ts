import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import type { weightPlace } from "../weightPlace";

/** A distance from a region of the skin. */
export function skinDistance(
  site: AutoMovieHumanoidRegion,
  shares?: Distance["shares"],
): Distance {
  return {
    from: { type: "site", site },
    ...(shares === undefined ? {} : { shares }),
  };
}

type Distance = weightPlace.IProps["up"];
