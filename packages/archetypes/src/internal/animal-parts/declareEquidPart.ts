import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { EQUID_JOINTS } from "../equid-body/EQUID_JOINTS";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import { HORSE_COLORS } from "../quadruped-anatomy/HORSE_COLORS";
import { declareSpeciesPart } from "./declareSpeciesPart";

/**
 * An equid at its author's sizes over those of its kind.
 *
 * @param own The kind's measured height, girth and mass; a warmblood's when absent.
 */
export function declareEquidPart(
  params: AutoMovieArchetypeEquid.IPartParams = {},
  own: { readonly withersHeight: number; readonly girth: number; readonly mass: number } = {
    withersHeight: 1.72,
    girth: 2.04,
    mass: 640,
  },
): IAutoMoviePartAssembly {
  return declareSpeciesPart({
    row: {
      body: { ...HORSE_BODY, ...params.body, colors: HORSE_COLORS },
      withers: own.withersHeight,
      girth: own.girth,
    },
    joints: EQUID_JOINTS,
    params,
    massKg: own.mass,
    material: "skin",
    footMaterial: "hoof",
  });
}
