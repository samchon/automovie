import type { AutoMovieEnvironmentStructure } from "../../templates/structure/AutoMovieEnvironmentStructure";
import { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";


/**
 * Compose a building of keyed levels, rooms, stairs and bare wall openings as a
 * reusable space that mounts part openings, fittings and nested child spaces.
 */
export function declareBuildingSpace(
  input: AutoMovieEnvironmentStructure.IBuildingSpaceProps,
): IAutoMoviePartSpace {
  const buildingId: string = input.buildingId ?? "building";
  const layout: IAutoMovieEnvironmentDeclaration = AutoMovieEnvironmentLayout.create({
    id: input.layoutId ?? `${input.id}-layout`,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    entries: [
      {
        id: buildingId,
        type: "place",
        ...(input.location === undefined ? {} : { location: input.location }),
        content: AutoMovieEnvironmentLayout.building(input.building),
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
