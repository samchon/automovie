import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { DEER_COLORS } from "./DEER_COLORS";
import { DEER_ANTLER_FORM } from "./DEER_ANTLER_FORM";
import { DEER_SPECIES } from "./DEER_SPECIES";
import type { DeerCohortsName } from "./DeerCohortsName";
import { declareDeerAntlers } from "./declareDeerAntlers";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** Only the male row has measured antlers. A lead requires complete mass. */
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
    rows: cohorts.map((key) => {
      const male = key === "boso-adult-male";
      const options: Record<string, IAutoMovieModelOption> = male
        ? { false: {}, true: {} }
        : { false: {} };
      return {
        ...DEER_SPECIES.cohorts[key],
        key,
        ...(params.antlers === undefined
          ? {}
          : { choices: { antlers: { value: String(params.antlers), options } } }),
        // The stock antlers grow with the animal.
        fragments: ({ scale }) => male && params.antlers !== false
          ? [declareDeerAntlers({
              ...DEER_ANTLER_FORM,
              curve: DEER_ANTLER_FORM.curve * scale,
              tipWidth: DEER_ANTLER_FORM.tipWidth * scale,
              baseLong: DEER_ANTLER_FORM.baseLong * scale,
              baseShort: DEER_ANTLER_FORM.baseShort * scale,
              ...params.antlerForm,
            }, params.colors?.antlers ?? DEER_COLORS.antlers)]
          : [],
      };
    }),
  });
}
