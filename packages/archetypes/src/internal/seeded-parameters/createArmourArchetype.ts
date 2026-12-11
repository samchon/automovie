import type {
  IAutoMovieArchetypeError,
  IAutoMovieValidation,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import type { IArmourProfileCell } from "../costume-fittings/IArmourProfileCell";
import type { IArmourProfileProfile } from "../costume-fittings/IArmourProfileProfile";
import { buildCostumeConstruction } from "../costume-fittings/buildCostumeConstruction";
import { helmetArmourCells } from "../costume-fittings/helmetArmourCells";
import { limbArmourCells } from "../costume-fittings/limbArmourCells";
import { torsoArmourCells } from "../costume-fittings/torsoArmourCells";

/** Admit the selected catalogue and fit before constructing its shell. */
export function createArmourArchetype(
  params: AutoMovieArchetypeArmour.IParams,
  seed?: number,
): IAutoMovieValidation<
  AutoMovieArchetypeArmour.IAssemblyModel,
  IAutoMovieArchetypeError
> {
  const variants: Readonly<
    Record<
      AutoMovieArchetypeArmour.Kind,
      (profile: IArmourProfileProfile) => readonly IArmourProfileCell[]
    >
  > = {
    openHelmet: helmetArmourCells,
    closedHelmet: helmetArmourCells,
    brimmedHelmet: helmetArmourCells,
    cuirass: torsoArmourCells,
    mail: torsoArmourCells,
    gauntlet: limbArmourCells,
    vambrace: limbArmourCells,
    greave: limbArmourCells,
  };
  return buildCostumeConstruction(params.kind, params, seed, variants[params.kind]);
}
