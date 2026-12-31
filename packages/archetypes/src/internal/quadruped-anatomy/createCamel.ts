import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAMEL_COHORTS_DRAW } from "./CAMEL_COHORTS_DRAW";
import { CAMEL_HUMPS } from "./CAMEL_HUMPS";
import { CAMEL_SPECIES } from "./CAMEL_SPECIES";
import type { CamelCohortsName } from "./CamelCohortsName";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** The pooled survey is selectable explicitly but is not a sixth morphotype. */
export function createCamel(
  params: AutoMovieArchetypeCamel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
  const cohorts = params.cohort === undefined
    ? CAMEL_COHORTS_DRAW
    : (Object.keys(CAMEL_SPECIES.cohorts) as CamelCohortsName[]);
  const humps = (params.humps ?? CAMEL_HUMPS).map((hump, k) => ({
    ...hump,
    id: k === 0 ? "hump" : `hump${k + 1}`,
  }));
  return declareQuadrupedAnimal<never>({
    ...params,
    ...CAMEL_SPECIES,
    seed,
    rows: cohorts.map((key) => ({
      ...CAMEL_SPECIES.cohorts[key],
      key,
      humps: humps.map(({ id }) => id),
      fragments: ({ body, withers: height }) => [
        {
          parts: humps.map(({ id, radius, color }) => ({
            id,
            color: color ?? body.colors.coat,
            shape: { type: "sphere" as const, radius: MEASURE.times(radius, height) },
          })),
          connections: humps.map(({ id, behind, rise = 0 }) => ({
            parent: {
              part: null,
              offset: {
                y: MEASURE.times(MEASURE.plus(body.back, rise), height),
                z: scaled(MEASURE.times(-1, behind), quantity("trunkLength")),
              },
            },
            child: { part: id },
          })),
        },
      ],
    })),
  });
}
