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
import { CAPRINE_JOINT_ANGLES } from "./CAPRINE_JOINT_ANGLES";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { DEER_COHORTS_SKELETONS } from "./DEER_COHORTS_SKELETONS";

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
      const body = buildDeerBody(key);
      const male = key === "boso-adult-male";
      const options: Record<string, IAutoMovieModelOption> = male
        ? { false: {}, true: {} }
        : { false: {} };
      return {
        key, body, withers, girth, bareMass: mass, foot: "hoof",
        neckLength: DEER_BODY_CONSTRUCTION.neckLength * withers,
        neckPitch: DEER_BODY_CONSTRUCTION.neckPitch,
        ...(params.antlers === undefined
          ? {}
          : { choices: { antlers: { value: String(params.antlers), options } } }),
        fragments: male && params.antlers !== false ? [declareDeerAntlers(0.5 * DEER_COHORTS_SKELETONS[key].headWidth)] : [],
      };
    }),
  });
}
