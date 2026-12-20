import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { DEER_BODY_CONSTRUCTION } from "./DEER_BODY_CONSTRUCTION";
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
  return declareQuadrupedAnimal<CreateCohortQuadrupedAffordance>({
    ...params, seed, family: "deer", name: "Boso sika",
    rows: cohorts.map((key) => {
      const { withers, girth, mass } = DEER_COHORTS_MEASURES[key];
      const body = buildDeerBody(key);
      const male = key === "boso-adult-male";
      return {
        key, body, withers, girth, bareMass: mass, foot: "hoof",
        neckLength: DEER_BODY_CONSTRUCTION.neckLength * withers,
        neckPitch: DEER_BODY_CONSTRUCTION.neckPitch,
        choices: {
          antlers: {
            value: String(params.antlers ?? male),
            options: (male
              ? { false: {}, true: {} }
              : { false: {} }) satisfies Record<string, IAutoMovieModelOption>,
          },
        },
        fragments: male && params.antlers !== false ? [declareDeerAntlers(body.head.radius * withers)] : [],
      };
    }),
  });
}
