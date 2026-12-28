import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpace } from "../../environments/AutoMovieArchetypeSpace";
import { declareEnvironment } from "../environment-declaration/declareEnvironment";
import { declareEnvironmentBuilding } from "../environment-declaration/declareEnvironmentBuilding";

/**
 * Compose a building of keyed levels, rooms, stairs and bare wall openings as a
 * reusable space that mounts part openings, fittings and nested child spaces.
 */
export function declareBuildingSpace(
  input: AutoMovieArchetypeSpace.IBuildingSpaceProps,
): IAutoMoviePartSpace {
  const buildingId: string = input.buildingId ?? "building";
  const layout: IAutoMovieEnvironmentDeclaration = declareEnvironment({
    id: input.layoutId ?? `${input.id}-layout`,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    entries: [
      {
        id: buildingId,
        type: "place",
        ...(input.location === undefined ? {} : { location: input.location }),
        content: declareEnvironmentBuilding(
          input.location,
          input.building,
          input.seed,
        ),
      },
      ...(input.entries ?? []),
    ],
  });
  return {
    type: "space",
    id: input.id,
    layout,
    places: input.places ?? [],
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}
