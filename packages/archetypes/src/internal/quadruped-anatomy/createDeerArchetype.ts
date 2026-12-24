import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAPRINE_JOINT_ANGLES } from "./CAPRINE_JOINT_ANGLES";
import { DEER_ANTLER_FORM } from "./DEER_ANTLER_FORM";
import { DEER_COHORTS_MEASURES } from "./DEER_COHORTS_MEASURES";
import type { DeerCohortsName } from "./DeerCohortsName";
import { buildDeerBody } from "./buildDeerBody";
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
    ...params, seed, family: "deer", angles: CAPRINE_JOINT_ANGLES, name: "Boso sika",
    rows: cohorts.map((key) => {
      const { withers, girth, mass } = DEER_COHORTS_MEASURES[key];
      const male = key === "boso-adult-male";
      const options: Record<string, IAutoMovieModelOption> = male
        ? { false: {}, true: {} }
        : { false: {} };
      return {
        key, body: buildDeerBody(key), withers, girth, bareMass: mass, foot: "hoof",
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
            })]
          : [],
      };
    }),
  });
}
