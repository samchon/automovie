import type { IAutoMovieArchetypeError, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeMail } from "../../weapons/AutoMovieArchetypeCostumeMail";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { torsoArmourCells } from "./torsoArmourCells";

/** Worn mail costume. */
export function createCostumeMailArchetype(
  params: AutoMovieArchetypeCostumeMail.IParams = {},
  seed?: number,
): IAutoMovieResult<
  AutoMovieArchetype<
    AutoMovieArchetypeCostumeMail.Affordance,
    AutoMovieArchetypeCostumeMail.Dimension
  >,
  IAutoMovieArchetypeError
> {
  return buildCostumeConstruction("mail", params, seed, torsoArmourCells);
}
