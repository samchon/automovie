import type { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";
import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMoviePartSpace,
} from "@automovie/interface";


/**
 * Compose one or more named bridges, ramps or stair passages with their
 * referenced layout entries and optional part placements as a reusable space.
 */
export function declarePassageSpace(
  input: AutoMovieEnvironmentSite.IPassageSpaceProps,
): IAutoMoviePartSpace {
  const passageEntries: readonly IAutoMovieEnvironmentEntry[] =
    input.passages.map(
      (item): IAutoMovieEnvironmentEntry => ({
        id: item.id,
        type: "connect",
        ...(item.location === undefined ? {} : { location: item.location }),
        content: AutoMovieEnvironmentFeature.passage(item.passage),
      }),
    );
  const layout: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: input.layoutId ?? `${input.id}-layout`,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    entries: [...(input.entries ?? []), ...passageEntries],
  };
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
