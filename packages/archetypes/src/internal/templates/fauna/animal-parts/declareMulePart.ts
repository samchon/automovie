import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../support/AutoMovieArchetypeEquid";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { MULE_RECIPE_MEASURES } from "../quadruped-anatomy/MULE_RECIPE_MEASURES";
import { declareEquidPart } from "./declareEquidPart";

const MULE_REFERENCE = {
  body: HORSE_BODY,
  ...MULE_RECIPE_MEASURES.female,
  saddleBehind: 0.45,
} as const;

export function declareMulePart(params: AutoMovieArchetypeEquid.IPartParams = {}): IAutoMoviePartAssembly {
  return declareEquidPart({ ...params, earLength: params?.earLength ?? 0.24 }, MULE_REFERENCE);
}
