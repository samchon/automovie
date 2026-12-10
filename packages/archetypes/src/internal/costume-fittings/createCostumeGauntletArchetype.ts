import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeGauntlet } from "../../weapons/AutoMovieArchetypeCostumeGauntlet";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { requireCostumeConstruction } from "./requireCostumeConstruction";
import { limbArmourCells } from "./limbArmourCells";

/** Worn gauntlet costume. */
export function createCostumeGauntletArchetype(
  params: AutoMovieArchetypeCostumeGauntlet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeGauntlet.Affordance,
  AutoMovieArchetypeCostumeGauntlet.Dimension
> {
  return requireCostumeConstruction(
    buildCostumeConstruction("gauntlet", params, seed, limbArmourCells),
  );
}
