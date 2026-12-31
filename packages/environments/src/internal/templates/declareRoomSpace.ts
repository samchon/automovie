import type { IAutoMoviePartSpace } from "@automovie/interface";

import { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
import type { AutoMovieEnvironmentRoom } from "../../templates/room/AutoMovieEnvironmentRoom";

export function declareRoomSpace(
  { id, layout, children, pieces, openings }: AutoMovieEnvironmentRoom.ISpace,
): IAutoMoviePartSpace {
  return {
    ...AutoMovieEnvironmentSpace.compose({
      id, layout, children,
      places: AutoMovieEnvironmentFixture.placementSet({ pieces }),
    }),
    openings,
  };
}
