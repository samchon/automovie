import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { createCurtainArchetype } from "./createCurtainArchetype";
import { createCurtainPanelArchetype } from "./createCurtainPanelArchetype";
import { createVenetianBlindsArchetype } from "./createVenetianBlindsArchetype";

/** A curtain's rod, its cloth or a venetian blind. */
export function createWindowCoveringArchetype(
  params: AutoMovieArchetypeWindowCovering.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindowCovering.Affordance,
  AutoMovieArchetypeWindowCovering.Dimension
> {
  if (params.kind === "curtain") return createCurtainArchetype(params, seed);
  return params.kind === "curtainPanel"
    ? createCurtainPanelArchetype(params, seed)
    : createVenetianBlindsArchetype(params, seed);
}
