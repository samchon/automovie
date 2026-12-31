import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";
import { DOG_JOINTS } from "../quadruped-anatomy/DOG_JOINTS";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { HORSE_COLORS } from "../quadruped-anatomy/HORSE_COLORS";
import { declareSpeciesPart } from "./declareSpeciesPart";

/** A four-legged animal of its author's own proportions, height, girth and mass. */
export function declareAnyQuadrupedPart(
  params: AutoMovieArchetypeQuadrupedBody.IPartParams,
): IAutoMoviePartAssembly {
  return declareSpeciesPart({
    row: {
      body: { ...HORSE_BODY, ...params.body, colors: HORSE_COLORS },
      // The author states both, so neither is taken from here.
      withers: 1,
      girth: 1,
    },
    joints: DOG_JOINTS,
    params,
    massKg: params.massKg,
    material: params.material ?? "skin",
    footMaterial: params.footMaterial ?? "hoof",
  });
}
