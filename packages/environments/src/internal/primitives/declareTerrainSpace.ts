import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";
import type { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";


/**
 * Compose a terrain layout with placed part occurrences (such as trees and site
 * furniture) and nested child spaces (such as buildings or rides on pads).
 */
export function declareTerrainSpace(
  input: AutoMovieEnvironmentSite.ITerrainSpaceProps,
): IAutoMoviePartSpace {
  const terrainId: string = input.terrainId ?? "terrain";
  const layout: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: input.layoutId ?? `${input.id}-layout`,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    entries: [
      {
        id: terrainId,
        type: "place",
        ...(input.location === undefined ? {} : { location: input.location }),
        content: AutoMovieEnvironmentFeature.terrain(input.terrain),
      },
      ...(input.entries ?? []),
    ],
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
