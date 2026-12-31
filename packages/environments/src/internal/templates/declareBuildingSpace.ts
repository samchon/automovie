import type { AutoMovieEnvironmentStructure } from "../../templates/structure/AutoMovieEnvironmentStructure";
import { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";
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
    ...(input.frame === undefined ? {} : { frame: input.frame }),
    ...(input.axes === undefined ? {} : { axes: input.axes }),
    ...(input.choices === undefined ? {} : { choices: input.choices }),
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
  return AutoMovieEnvironmentSpace.compose({
    id: input.id,
    layout,
    places: input.places ?? [],
    ...(input.openings === undefined ? {} : { openings: input.openings }),
    ...(input.children === undefined ? {} : { children: input.children }),
    ...(input.location === undefined ? {} : { location: input.location }),
  });
}
