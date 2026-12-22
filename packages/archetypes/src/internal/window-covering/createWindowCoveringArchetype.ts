import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { createCurtainArchetype } from "./createCurtainArchetype";
import { createVenetianBlindsArchetype } from "./createVenetianBlindsArchetype";

/** A curtain or a venetian blind. */
export function createWindowCoveringArchetype(
  params: AutoMovieArchetypeWindowCovering.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindowCovering.Affordance,
  AutoMovieArchetypeWindowCovering.Dimension
> {
  return params.kind === "curtain"
    ? createCurtainArchetype(params, seed)
    : createVenetianBlindsArchetype(params, seed);
}
