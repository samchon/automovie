import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeHelmet } from "../../weapons/AutoMovieArchetypeCostumeHelmet";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { requireCostumeConstruction } from "./requireCostumeConstruction";
import { helmetArmourCells } from "./helmetArmourCells";

/** Worn helmet costume. */
export function createCostumeHelmetArchetype(
  params: AutoMovieArchetypeCostumeHelmet.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeHelmet.Affordance,
  AutoMovieArchetypeCostumeHelmet.Dimension
> {
  const kind: AutoMovieArchetypeCostumeHelmet.Kind = params.kind;
  return requireCostumeConstruction(
    buildCostumeConstruction(kind, params, seed, helmetArmourCells),
  );
}
