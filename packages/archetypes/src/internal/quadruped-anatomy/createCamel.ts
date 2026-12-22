import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAMEL_BODY_CONSTRUCTION } from "./CAMEL_BODY_CONSTRUCTION";
import { CAMEL_COHORTS_DRAW } from "./CAMEL_COHORTS_DRAW";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_COHORTS_NAMES } from "./CAMEL_COHORTS_NAMES";
import { CAMEL_CONSTRUCTION } from "./CAMEL_CONSTRUCTION";
import { buildCamelBody } from "./buildCamelBody";
import { CAMELID_JOINT_ANGLES } from "./CAMELID_JOINT_ANGLES";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** The pooled survey is selectable explicitly but is not a sixth morphotype. */
export function createCamel(
  params: AutoMovieArchetypeCamel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
  const cohorts = params.cohort === undefined ? CAMEL_COHORTS_DRAW : CAMEL_COHORTS_NAMES;
  return declareQuadrupedAnimal<CreateCohortQuadrupedAffordance>({
    ...params, seed, family: "camel", angles: CAMELID_JOINT_ANGLES, name: "Mauritanian dromedary",
    rows: cohorts.map((key) => {
      const { withers, girth, neck, neckGirth } = CAMEL_COHORTS_MEASURES[key];
      const body = buildCamelBody(key);
      return {
        key, body, withers, girth, girths: { neck: neckGirth }, foot: "paw", neckLength: neck,
        neckPitch: CAMEL_BODY_CONSTRUCTION.neckPitch, hump: "hump",
        fragments: [{
          parts: [{
            id: "hump", color: "#ae8b59",
            shape: { type: "sphere", radius: CAMEL_CONSTRUCTION.humpRadius * withers },
          }],
          connections: [{
            parent: { part: null, offset: {
              y: body.back * withers,
              z: scaled(-CAMEL_CONSTRUCTION.humpBehind, quantity("trunkLength")),
            } },
            child: { part: "hump" },
          }],
        }],
      };
    }),
  });
}
