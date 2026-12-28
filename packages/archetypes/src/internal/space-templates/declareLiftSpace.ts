import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpace } from "../../environments/AutoMovieArchetypeSpace";
import { declareEnvironment } from "../environment-declaration/declareEnvironment";
import { declareEnvironmentLift } from "../environment-declaration/declareEnvironmentLift";

/**
 * Compose a vertical lift shaft, keyed stops and optional part placements or
 * child spaces as a reusable space declaration.
 */
export function declareLiftSpace(
  input: AutoMovieArchetypeSpace.ILiftSpaceProps,
): IAutoMoviePartSpace {
  const liftId: string = input.liftId ?? "lift";
  const layout: IAutoMovieEnvironmentDeclaration = declareEnvironment({
    id: input.layoutId ?? `${input.id}-layout`,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    entries: [
      {
        id: liftId,
        type: "place",
        ...(input.location === undefined ? {} : { location: input.location }),
        content: declareEnvironmentLift(input.lift),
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
