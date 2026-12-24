import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { createCrateLoad } from "./createCrateLoad";
import { createSackLoad } from "./createSackLoad";

/** A floor-standing open crate or filled sack with its length along X. */
export function createLoadArchetype(
  params: AutoMovieArchetypeLoad.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoad.Affordance,
  AutoMovieArchetypeLoad.Dimension
> {
  switch (params.kind) {
    case "crate":
      return createCrateLoad(params, seed);
    case "sack":
      return createSackLoad(params, seed);
  }
}
