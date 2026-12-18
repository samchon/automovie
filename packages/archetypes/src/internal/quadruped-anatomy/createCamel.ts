import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeCamel } from "../../animals/wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { admitQuadrupedEquipmentFit } from "../quadruped-equipment/admitQuadrupedEquipmentFit";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CREATE_COHORT_QUADRUPED_TEMPO } from "../quadruped-placement/CREATE_COHORT_QUADRUPED_TEMPO";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { CAMEL_BODY_CONSTRUCTION } from "./CAMEL_BODY_CONSTRUCTION";
import { CAMEL_COHORTS_DRAW } from "./CAMEL_COHORTS_DRAW";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_COHORTS_NAMES } from "./CAMEL_COHORTS_NAMES";
import { CAMEL_CONSTRUCTION } from "./CAMEL_CONSTRUCTION";
import type { CamelCohortsName } from "./CamelCohortsName";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { admitQuadrupedInputs } from "./admitQuadrupedInputs";
import { bandQuadrupedCollar } from "./bandQuadrupedCollar";
import { buildCamelBody } from "./buildCamelBody";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import { nameQuadrupedCollarWidth } from "./nameQuadrupedCollarWidth";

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
  const errors = admitQuadrupedInputs("camel", {
    mass: params.mass,
    tempo: params.tempo,
    lead,
    equipment,
  });
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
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
    fixed: { collarWidth: lead?.width, tempo: params.tempo },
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
              ...bandQuadrupedCollar(
                CREATE_COHORT_QUADRUPED_TEMPO,
                lead,
                CAMEL_COHORTS_MEASURES[name].neck,
              ),
            },
          ]),
        ) as Record<
          CamelCohortsName,
          IAutoMovieModelOption<AutoMovieArchetypeQuadrupedBody.Dimension>
        >,
      },
    },
  });
  if (!dimensions.success)
    return {
      ...dimensions,
      errors: nameQuadrupedCollarWidth(dimensions.errors, "lead"),
    };
  const cohort: CamelCohortsName = dimensions.value.choices.cohort;
  const { withers, girth } = CAMEL_COHORTS_MEASURES[cohort];
  const body: AutoMovieArchetypeQuadrupedBody.IBody = buildCamelBody(cohort);
  if (equipment !== undefined) {
    const unfit = admitQuadrupedEquipmentFit("camel", equipment, {
      body,
      withers,
      girth,
      neck: CAMEL_COHORTS_MEASURES[cohort].neck,
      pitch: CAMEL_BODY_CONSTRUCTION.neckPitch,
    });
    if (unfit.length > 0) return refusedArchetypeConstruction(unfit);
  }
  const hump: number = sumArchetypeTerms([
    CAMEL_CONSTRUCTION.humpRadius,
    withers,
  ]);
  const station = {
    y: sumArchetypeTerms([1, body.back, withers]),
    z: sumArchetypeTerms([
      -CAMEL_CONSTRUCTION.humpBehind,
      body.lengths.trunk,
      withers,
    ]),
  };
  const neck: number = sumArchetypeTerms([1, body.neck.radius, withers]);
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
          : [declareQuadrupedLead(lead, neck)]),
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
