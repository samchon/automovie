import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeGreave } from "../../weapons/AutoMovieArchetypeCostumeGreave";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { requireCostumeConstruction } from "./requireCostumeConstruction";
import { limbArmourCells } from "./limbArmourCells";

/** Worn lower-leg costume. */
export function createCostumeGreaveArchetype(
  params: AutoMovieArchetypeCostumeGreave.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeGreave.Affordance,
  AutoMovieArchetypeCostumeGreave.Dimension
> {
  return requireCostumeConstruction(
    buildCostumeConstruction("greave", params, seed, limbArmourCells),
  );
}
