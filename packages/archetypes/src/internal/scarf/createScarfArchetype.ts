import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScarf } from "../../models/props/equipment/AutoMovieArchetypeScarf";
import { createFlatScarf } from "./createFlatScarf";
import { createWornScarf } from "./createWornScarf";

/** A woven scarf, lying flat or laid round a neck. */
export function createScarfArchetype(
  params: AutoMovieArchetypeScarf.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeScarf.Affordance,
  AutoMovieArchetypeScarf.Dimension
> {
  return params.drape === "flat"
    ? createFlatScarf(params, seed)
    : createWornScarf(params, seed);
}
