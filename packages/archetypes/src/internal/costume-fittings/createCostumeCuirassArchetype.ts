import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { ArmourTorso } from "./ArmourTorso";

import { CostumeConstruction } from "./CostumeConstruction";

import { AutoMovieArchetypeCostumeCuirass } from "../../weapons/AutoMovieArchetypeCostumeCuirass";

export function createCostumeCuirassArchetype(
  params: AutoMovieArchetypeCostumeCuirass.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCostumeCuirass.Affordance,
  AutoMovieArchetypeCostumeCuirass.Dimension
> {
  return CostumeConstruction("cuirass", params, seed, ArmourTorso);
}
