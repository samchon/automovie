import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { declareRoomPlacementSet } from "./declareRoomPlacementSet";

/**
 * Compose a reusable room space from a placement set, optional layout shell,
 * openings and child spaces.
 */
export function declareRoomSpace(
  input: AutoMovieArchetypeEnvironmentFurnishing.IRoomSpaceProps,
): IAutoMoviePartSpace {
  return {
    type: "space",
    id: input.id,
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    places: [
      ...declareRoomPlacementSet({
        pieces: input.pieces,
        groups: input.groups,
      }),
      ...(input.places ?? []),
    ],
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}
