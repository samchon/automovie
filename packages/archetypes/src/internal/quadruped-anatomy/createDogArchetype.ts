import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../animals/domestic/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { DOG_RECIPE_MODELS } from "./DOG_RECIPE_MODELS";
import { DOG_RECIPE_TEMPO } from "./DOG_RECIPE_TEMPO";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import type { DogCohort } from "./DogCohort";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { admitQuadrupedInputs } from "./admitQuadrupedInputs";
import { bandQuadrupedCollar } from "./bandQuadrupedCollar";
import { buildDogBody } from "./buildDogBody";
import { declareDogEars } from "./declareDogEars";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import { nameQuadrupedCollarWidth } from "./nameQuadrupedCollarWidth";

/** Draw one Husky cohort and compile it with its optional collar and lead. */
export function createDogArchetype(
  params: AutoMovieArchetypeDog.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDog.Affordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { collar } = params;
  const errors = admitQuadrupedInputs("dog", {
    mass: params.mass,
    tempo: params.tempo,
    lead: collar,
    leadField: "collar",
  });
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  // The neck runs from its root, below the back, to the poll above it: its
  // length over the height at the withers, squared.
  const square: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { rise: 2 } },
        { factor: 2, powers: { rise: 1, root: 1 } },
        { factor: 1, powers: { root: 2 } },
        { factor: 1, powers: { ahead: 2 } },
      ],
    },
    {
      rise: DOG_SKELETON_SITES.pollRise,
      root: DOG_SKELETON_SITES.neckRoot,
      ahead: DOG_SKELETON_SITES.pollAhead,
    },
  );
  const option = (
    name: DogCohort,
  ): IAutoMovieModelOption<AutoMovieArchetypeQuadrupedBody.Dimension> => ({
    figures: DOG_RECIPE_MODELS[name],
    ...bandQuadrupedCollar(
      DOG_RECIPE_TEMPO,
      collar,
      AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            {
              factor: DOG_RECIPE_MODELS[name].withersHeight!,
              powers: { square: 0.5 },
            },
          ],
        },
        { square },
      ),
    ),
  });
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeQuadrupedBody.Dimension,
    { cohort: DogCohort }
  >({
    family: "dog",
    units: QUADRUPED_UNITS,
    seed,
    fixed: { collarWidth: collar?.width, tempo: params.tempo },
    choices: {
      cohort: {
        value: params.cohort,
        options: {
          pet: option("pet"),
          show: option("show"),
          sled: option("sled"),
        },
      },
    },
  });
  if (!dimensions.success)
    return {
      ...dimensions,
      errors: nameQuadrupedCollarWidth(dimensions.errors, "collar"),
    };
  const cohort: DogCohort = dimensions.value.choices.cohort;
  const withers: number = dimensions.value.values.withersHeight!;
  const body: AutoMovieArchetypeQuadrupedBody.IBody = buildDogBody(cohort);
  return AutoMovieArchetype.compile(
    declareQuadrupedAnimal({
      id: params.id,
      name: `${cohort} Husky prototype`,
      dimensions: dimensions.value,
      mass: params.mass,
      body,
      foot: "paw",
      ears: true,
      fragments: [
        declareDogEars(
          cohort,
          sumArchetypeTerms([1, body.head.radius, withers]),
        ),
        ...(collar === undefined
          ? []
          : [
              declareQuadrupedLead(
                collar,
                sumArchetypeTerms([1, body.neck.radius, withers]),
                HAND,
              ),
            ]),
      ],
    }),
  );
}

/** Height of an adult's hand holding a walking leash, metres. */
const HAND: number = 0.95;
