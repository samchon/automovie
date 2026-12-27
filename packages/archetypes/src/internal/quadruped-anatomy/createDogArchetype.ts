import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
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
      fragments: ({ body, scale }) =>
        body.head.ears !== undefined
          ? []
          : [declareDogEars(key, scale, body.colors.coat)],
    })),
  });
}
