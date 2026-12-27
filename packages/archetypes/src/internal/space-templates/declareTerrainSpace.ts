import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpace } from "../../environments/AutoMovieArchetypeSpace";
import { declareEnvironment } from "../environment-declaration/declareEnvironment";

/**
 * Compose a terrain layout with placed part occurrences (such as trees and site
 * furniture) and nested child spaces (such as buildings or rides on pads).
 */
export function declareTerrainSpace(
  input: AutoMovieArchetypeSpace.ITerrainSpaceProps,
): IAutoMoviePartSpace {
  const terrainId: string = input.terrainId ?? "terrain";
  const layout: IAutoMovieEnvironmentDeclaration = declareEnvironment({
    id: input.layoutId ?? `${input.id}-layout`,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    entries: [
      {
        id: terrainId,
        type: "place",
        ...(input.location === undefined ? {} : { location: input.location }),
        content: { type: "terrain", ...input.terrain },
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
