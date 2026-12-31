import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { MEASURE } from "../authored-measures/MEASURE";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { OX_COLORS } from "./OX_COLORS";
import { OX_EARS } from "./OX_EARS";
import { OX_HORNS } from "./OX_HORNS";
import { OX_LIMB_SEGMENTS } from "./OX_LIMB_SEGMENTS";
import { OX_PROFILE } from "./OX_PROFILE";
import { OX_SPECIES } from "./OX_SPECIES";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";
import { declareOxHead } from "./declareOxHead";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** Kathani surface measurements with explicit limb controls and tack. */
export function createOxArchetype(
  params: AutoMovieArchetypeOx.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  CreateCohortQuadrupedAffordance | "poll" | "horns" | "hind"
> {
  const { horns, ears, rig } = params;
  const { digit = OX_LIMB_SEGMENTS.digit } = rig;
  const key = "kathani-working-bullock";
  return declareQuadrupedAnimal<"poll" | "horns" | "hind">({
    ...params,
    ...OX_SPECIES,
    seed,
    cohort: key,
    rows: [{
      ...OX_SPECIES.cohorts[key],
      key,
      ears: true,
      body: buildQuadrupedBodyProfile({
        ...OX_PROFILE,
        measures: { ...OX_PROFILE.measures, neck: rig.neck },
        fore: [...rig.fore, digit],
        hind: [...rig.hind, digit],
      }),
      // The stock horns and ears grow with the animal.
      fragments: ({ body, scale }) => [declareOxHead(
        horns === false ? undefined : {
          ...OX_HORNS, length: MEASURE.times(OX_HORNS.length, scale), radius: MEASURE.times(OX_HORNS.radius, scale), ...horns,
        },
        body.head.ears !== undefined ? undefined : {
          ...OX_EARS, length: MEASURE.times(OX_EARS.length, scale), radius: MEASURE.times(OX_EARS.radius, scale), ...ears,
        },
        { ...OX_COLORS, ...params.colors },
      )],
    }],
  });
}
