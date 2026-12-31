import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { MEASURE } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { DEER_ANTLER_FORM } from "./DEER_ANTLER_FORM";
import { DEER_COLORS } from "./DEER_COLORS";
import { DEER_SPECIES } from "./DEER_SPECIES";
import type { DeerCohortsName } from "./DeerCohortsName";
import { declareDeerAntlers } from "./declareDeerAntlers";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/**
 * A deer of either sex, with the stag's measured antlers where it bears any. A
 * lead requires complete mass.
 */
export function createDeerArchetype(
  params: AutoMovieArchetypeDeer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
  const cohorts: readonly DeerCohortsName[] =
    params.antlers === true && params.cohort === undefined
      ? ["boso-adult-male"]
      : ["boso-adult-male", "boso-adult-female"];
  return declareQuadrupedAnimal<never>({
    ...params,
    ...DEER_SPECIES,
    seed,
    units: { tines: "" },
    rows: cohorts.map((key) => {
      const { antlers = key === "boso-adult-male" } = params;
      return {
        ...DEER_SPECIES.cohorts[key],
        key,
        // The stock antlers grow with the animal.
        measurements: antlers ? {
          fixed: { tines: params.antlerForm?.tines ?? DEER_ANTLER_FORM.tines },
          limits: { tines: countLimit(0, "Whole branches on each antler.", MOST_COPIES) },
        } : undefined,
        fragments: ({ scale }) => antlers
          ? [declareDeerAntlers({
              ...DEER_ANTLER_FORM,
              curve: MEASURE.times(DEER_ANTLER_FORM.curve, scale),
              tipWidth: MEASURE.times(DEER_ANTLER_FORM.tipWidth, scale),
              baseLong: MEASURE.times(DEER_ANTLER_FORM.baseLong, scale),
              baseShort: MEASURE.times(DEER_ANTLER_FORM.baseShort, scale),
              ...params.antlerForm,
            }, params.colors?.antlers ?? DEER_COLORS.antlers)]
          : [],
      };
    }),
  });
}
