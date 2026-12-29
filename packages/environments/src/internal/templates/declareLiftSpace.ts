import type { AutoMovieEnvironmentStructure } from "../../templates/structure/AutoMovieEnvironmentStructure";
import { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";


/**
 * Compose a vertical lift shaft, keyed stops and optional part placements or
 * child spaces as a reusable space declaration.
 */
export function declareLiftSpace(
  input: AutoMovieEnvironmentStructure.ILiftSpaceProps,
): IAutoMoviePartSpace {
  const liftId: string = input.liftId ?? "lift";
  const layout: IAutoMovieEnvironmentDeclaration = AutoMovieEnvironmentLayout.create({
    id: input.layoutId ?? `${input.id}-layout`,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
    entries: [
      {
        id: liftId,
        type: "place",
        ...(input.location === undefined ? {} : { location: input.location }),
        content: AutoMovieEnvironmentLayout.lift(input.lift),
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
