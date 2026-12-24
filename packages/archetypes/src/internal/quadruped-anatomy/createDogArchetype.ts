import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { DOG_SKELETON_SITES } from "./DOG_SKELETON_SITES";
import { DOG_SPECIES } from "./DOG_SPECIES";
import { declareDogEars } from "./declareDogEars";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** The compiler selects one complete row for the torso, limbs, ears and lead. */
export function createDogArchetype(
  params: AutoMovieArchetypeDog.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
  const { collar } = params;
  return declareQuadrupedAnimal<never>({
    ...params,
    ...DOG_SPECIES,
    seed,
    lead: collar,
    rows: (["pet", "show", "sled"] as const).map((key) => ({
      ...DOG_SPECIES.cohorts[key],
      key,
      ears: true,
      fragments: ({ body, withers, scale }) => body.head.ears !== undefined
        ? []
        : [declareDogEars(
            key,
            (typeof body.head.radius === "number" ? body.head.radius : DOG_SKELETON_SITES.headRadius) * withers,
            scale,
            body.colors.coat,
          )],
    })),
  });
}
