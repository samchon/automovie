import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAMELID_JOINT_ANGLES } from "./CAMELID_JOINT_ANGLES";
import { CAMEL_COHORTS_DRAW } from "./CAMEL_COHORTS_DRAW";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_COHORTS_NAMES } from "./CAMEL_COHORTS_NAMES";
import { CAMEL_HUMPS } from "./CAMEL_HUMPS";
import { buildCamelBody } from "./buildCamelBody";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** The pooled survey is selectable explicitly but is not a sixth morphotype. */
export function createCamel(
  params: AutoMovieArchetypeCamel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
  const cohorts = params.cohort === undefined
    ? CAMEL_COHORTS_DRAW
    : CAMEL_COHORTS_NAMES;
  const humps = (params.humps ?? CAMEL_HUMPS).map((hump, k) => ({
    ...hump,
    id: k === 0 ? "hump" : `hump${k + 1}`,
  }));
  return declareQuadrupedAnimal<never>({
    ...params,
    seed,
    family: "camel",
    angles: CAMELID_JOINT_ANGLES,
    name: "Mauritanian dromedary",
    rows: cohorts.map((key) => {
      const { withers, girth, neckGirth } = CAMEL_COHORTS_MEASURES[key];
      return {
        key,
        body: buildCamelBody(key),
        withers,
        girth,
        girths: { neck: neckGirth },
        foot: "paw",
        humps: humps.map(({ id }) => id),
        fragments: ({ body, withers: height }) => [
          {
            parts: humps.map(({ id, radius, color }) => ({
              id,
              color: color ?? HAIR,
              shape: { type: "sphere" as const, radius: radius * height },
            })),
            connections: humps.map(({ id, behind, rise = 0 }) => ({
              parent: {
                part: null,
                offset: {
                  y: (body.back + rise) * height,
                  z: scaled(-behind, quantity("trunkLength")),
                },
              },
              child: { part: id },
            })),
          },
        ],
      };
    }),
  });
}

/** The colour of a hump that states none. */
const HAIR: string = "#ae8b59";
