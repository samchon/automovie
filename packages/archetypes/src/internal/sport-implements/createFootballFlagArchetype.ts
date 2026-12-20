import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { declareFootballFlag } from "./declareFootballFlag";

/** Compile one flag of a flag football belt. */
export function createFootballFlagArchetype(
  params: AutoMovieArchetypeFootballFlag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFootballFlag.Affordance,
  never
> {
  return declareFootballFlag({
    family: "footballFlag",
    units: {},
    seed,
  }, params);
}
