import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeMail } from "../../weapons/AutoMovieArchetypeCostumeMail";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { requireCostumeConstruction } from "./requireCostumeConstruction";
import { torsoArmourCells } from "./torsoArmourCells";

/** Worn mail costume. */
export function createCostumeMailArchetype(
  params: AutoMovieArchetypeCostumeMail.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeMail.Affordance,
  AutoMovieArchetypeCostumeMail.Dimension
> {
  return requireCostumeConstruction(
    buildCostumeConstruction("mail", params, seed, torsoArmourCells),
  );
}
