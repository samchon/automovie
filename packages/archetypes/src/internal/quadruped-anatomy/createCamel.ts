import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeCamel } from "../../animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAMEL_COHORTS_DRAW } from "./CAMEL_COHORTS_DRAW";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_COHORTS_NAMES } from "./CAMEL_COHORTS_NAMES";
import { CAMEL_CONSTRUCTION } from "./CAMEL_CONSTRUCTION";
import type { CamelCohortsName } from "./CamelCohortsName";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { bandQuadrupedCollar } from "./bandQuadrupedCollar";
import { buildCamelBody } from "./buildCamelBody";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { declareQuadrupedLead } from "./declareQuadrupedLead";

/**
 * Draw one dromedary reference and compile it with its hump and optional tack.
 *
 * A seed draws among the five morphotypes; without one the pooled mean stands.
 */
export function createCamel(
  params: AutoMovieArchetypeCamel.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  CreateCohortQuadrupedAffordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { lead, equipment } = params;
  const names: readonly CamelCohortsName[] =
    params.cohort === undefined && seed !== undefined
      ? CAMEL_COHORTS_DRAW
      : CAMEL_COHORTS_NAMES;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeQuadrupedBody.Dimension,
    { cohort: CamelCohortsName }
  >({
    family: "camel",
    units: QUADRUPED_UNITS,
    seed,
    fixed: { collarWidth: lead?.width },
    choices: {
      cohort: {
        value: params.cohort,
        options: Object.fromEntries(
          names.map((name: CamelCohortsName) => [
            name,
            {
              figures: {
                withersHeight: CAMEL_COHORTS_MEASURES[name].withers,
                girth: CAMEL_COHORTS_MEASURES[name].girth,
              },
              ...bandQuadrupedCollar(lead, CAMEL_COHORTS_MEASURES[name].neck),
            },
          ]),
        ) as Record<
          CamelCohortsName,
          IAutoMovieModelOption<AutoMovieArchetypeQuadrupedBody.Dimension>
        >,
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const cohort: CamelCohortsName = dimensions.value.choices.cohort;
  const { withers, girth } = CAMEL_COHORTS_MEASURES[cohort];
  const body: AutoMovieArchetypeQuadrupedBody.IBody = buildCamelBody(cohort);
  const hump: number = withers * CAMEL_CONSTRUCTION.humpRadius;
  const station = {
    y: body.back * withers,
    z: -CAMEL_CONSTRUCTION.humpBehind * body.lengths.trunk * withers,
  };
  return AutoMovieArchetype.compile(
    declareQuadrupedAnimal<CreateCohortQuadrupedAffordance>({
      id: params.id,
      name: "Mauritanian dromedary prototype",
      dimensions: dimensions.value,
      mass: params.mass,
      body,
      foot: "paw",
      fragments: [
        {
          parts: [
            {
              id: "hump",
              color: "#ae8b59",
              shape: { type: "sphere", radius: hump },
            },
          ],
          connections: [
            {
              parent: { part: null, offset: station },
              child: { part: "hump" },
            },
          ],
        },
        ...(lead === undefined
          ? []
          : [declareQuadrupedLead(lead, body.neck.radius * withers)]),
        ...(equipment === undefined
          ? []
          : [
              declareQuadrupedEquipment({
                params: equipment,
                body,
                withers,
                girth,
                hump: "hump",
              }),
            ]),
      ],
    }),
  );
}
