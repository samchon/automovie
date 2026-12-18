import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeDeer } from "../../animals/wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CREATE_COHORT_QUADRUPED_TEMPO } from "../quadruped-placement/CREATE_COHORT_QUADRUPED_TEMPO";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { DEER_BODY_CONSTRUCTION } from "./DEER_BODY_CONSTRUCTION";
import { DEER_COHORTS_MEASURES } from "./DEER_COHORTS_MEASURES";
import type { DeerCohortsName } from "./DeerCohortsName";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { admitQuadrupedInputs } from "./admitQuadrupedInputs";
import { bandQuadrupedCollar } from "./bandQuadrupedCollar";
import { buildDeerBody } from "./buildDeerBody";
import { declareDeerAntlers } from "./declareDeerAntlers";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import { nameQuadrupedCollarWidth } from "./nameQuadrupedCollarWidth";

/**
 * Draw one adult Boso sika reference and compile it with its antlers and
 * optional lead. Asking for antlers leaves the male reference alone to choose.
 */
export function createDeerArchetype(
  params: AutoMovieArchetypeDeer.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  CreateCohortQuadrupedAffordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { lead, antlers } = params;
  const errors = admitQuadrupedInputs("deer", {
    mass: params.mass,
    tempo: params.tempo,
    lead,
  });
  if (lead !== undefined && params.mass === undefined)
    errors.push(
      createArchetypeError({
        kind: "parameter",
        archetype: "deer",
        axis: "mass",
        value: null,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "kg",
          open: "minimum",
        },
        reason: "the cohort's mean mass is a bare animal's, without a lead",
        fix: "supply the mass of the deer with its lead",
      }),
    );
  if (antlers === true && params.cohort === "boso-adult-female")
    errors.push(
      createArchetypeError({
        kind: "parameter",
        archetype: "deer",
        axis: "antlers",
        value: true,
        feasible: { kind: "alternatives", values: ["false"] },
        reason: "the female reference has no sourced male antler geometry",
        fix: "omit antlers or select the adult male reference",
      }),
    );
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const option = (
    name: DeerCohortsName,
  ): IAutoMovieModelOption<AutoMovieArchetypeQuadrupedBody.Dimension> => {
    const { withers, girth, mass } = DEER_COHORTS_MEASURES[name];
    return {
      figures: {
        withersHeight: withers,
        girth,
        ...(params.mass === undefined ? { mass } : {}),
      },
      ...bandQuadrupedCollar(
        CREATE_COHORT_QUADRUPED_TEMPO,
        lead,
        sumArchetypeTerms([DEER_BODY_CONSTRUCTION.neckLength, withers]),
      ),
    };
  };
  const male = { "boso-adult-male": option("boso-adult-male") } as const;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeQuadrupedBody.Dimension,
    { cohort: DeerCohortsName }
  >({
    family: "deer",
    units: QUADRUPED_UNITS,
    seed,
    fixed: { collarWidth: lead?.width, tempo: params.tempo },
    choices: {
      cohort: {
        value: params.cohort,
        options: (antlers === true
          ? male
          : {
              ...male,
              "boso-adult-female": option("boso-adult-female"),
            }) as Record<
          DeerCohortsName,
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
  const cohort: DeerCohortsName = dimensions.value.choices.cohort;
  const stag: boolean = cohort === "boso-adult-male";
  const withers: number = dimensions.value.values.withersHeight!;
  const body: AutoMovieArchetypeQuadrupedBody.IBody = buildDeerBody(cohort);
  return AutoMovieArchetype.compile(
    declareQuadrupedAnimal<CreateCohortQuadrupedAffordance>({
      id: params.id,
      name: `adult ${stag ? "male" : "female"} Boso sika prototype`,
      dimensions: dimensions.value,
      mass: params.mass,
      body,
      foot: "hoof",
      fragments: [
        ...(stag && antlers !== false
          ? [
              declareDeerAntlers(
                sumArchetypeTerms([1, body.head.radius, withers]),
              ),
            ]
          : []),
        ...(lead === undefined
          ? []
          : [
              declareQuadrupedLead(
                lead,
                sumArchetypeTerms([1, body.neck.radius, withers]),
              ),
            ]),
      ],
    }),
  );
}
