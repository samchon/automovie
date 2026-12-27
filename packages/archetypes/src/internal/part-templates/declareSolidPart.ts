import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";

/**
 * Declare a single primitive leaf part with explicit local ports, sites and optional high-detail drawing.
 */
export function declareSolidPart(input: {
  readonly shape: IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Shape,
    string
  >;
  readonly material?: string;
  readonly weight: IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;
  readonly ports: IAutoMoviePartLeaf["ports"];
  readonly sites?: IAutoMoviePartLeaf["sites"];
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
  readonly boundaries?: IAutoMoviePartLeaf["boundaries"];
}): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: input.shape,
      ...(input.material !== undefined ? { material: input.material } : {}),
      weight: input.weight,
    },
    ports: input.ports,
    ...(input.sites !== undefined ? { sites: input.sites } : {}),
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
    ...(input.boundaries !== undefined ? { boundaries: input.boundaries } : {}),
  });
}
