import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../animals/domestic/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { DOG_RECIPE_MODELS } from "./DOG_RECIPE_MODELS";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import type { DogCohort } from "./DogCohort";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { bandQuadrupedCollar } from "./bandQuadrupedCollar";
import { buildDogBody } from "./buildDogBody";
import { declareDogEars } from "./declareDogEars";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { declareQuadrupedLead } from "./declareQuadrupedLead";

/** Draw one Husky cohort and compile it with its optional collar and lead. */
export function createDogArchetype(
  params: AutoMovieArchetypeDog.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDog.Affordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { collar } = params;
  const option = (
    name: DogCohort,
  ): IAutoMovieModelOption<AutoMovieArchetypeQuadrupedBody.Dimension> => ({
    figures: DOG_RECIPE_MODELS[name],
    ...bandQuadrupedCollar(
      collar,
      Math.hypot(
        DOG_SKELETON_SITES.pollRise + DOG_SKELETON_SITES.neckRoot,
        DOG_SKELETON_SITES.pollAhead,
      ) * DOG_RECIPE_MODELS[name].withersHeight!,
    ),
  });
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeQuadrupedBody.Dimension,
    { cohort: DogCohort }
  >({
    family: "dog",
    units: QUADRUPED_UNITS,
    seed,
    fixed: { collarWidth: collar?.width },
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
  if (!dimensions.success) return dimensions;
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
        declareDogEars(cohort, body.head.radius * withers),
        ...(collar === undefined
          ? []
          : [
              declareQuadrupedLead(
                collar,
                body.neck.radius * withers,
                HAND,
              ),
            ]),
      ],
    }),
  );
}

/** Height of an adult's hand holding a walking leash, metres. */
const HAND: number = 0.95;
