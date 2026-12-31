import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCat } from "../../../../templates/animals/AutoMovieArchetypeCat";
import { CAT_SPECIES } from "../quadruped-anatomy/CAT_SPECIES";
import { declareSpeciesPart } from "./declareSpeciesPart";

/** An adult domestic cat with the bare mass of its reference. */
export function declareCatPart(
  params: AutoMovieArchetypeCat.IPartParams = {},
): IAutoMoviePartAssembly {
  return declareSpeciesPart({
    row: CAT_SPECIES.cohorts.adult,
    joints: CAT_SPECIES.joints,
    params,
    massKg: 4.5,
    material: "skin",
    footMaterial: "skin",
  });
}
