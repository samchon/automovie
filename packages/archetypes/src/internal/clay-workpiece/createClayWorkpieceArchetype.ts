import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { createClayMound } from "./createClayMound";
import { createClayVessel } from "./createClayVessel";

/** Build one form of clay through its own builder. */
export function createClayWorkpieceArchetype(
  params: AutoMovieArchetypeClayWorkpiece.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClayWorkpiece.Affordance,
  AutoMovieArchetypeClayWorkpiece.Dimension
> {
  switch (params.kind) {
    case "mound":
      return createClayMound(params, seed);
    case "vessel":
      return createClayVessel(params, seed);
  }
}
