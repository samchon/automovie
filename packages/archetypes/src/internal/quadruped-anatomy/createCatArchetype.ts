import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAT_SPECIES } from "./CAT_SPECIES";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** One bare adult cat with paired ears and a measured bare mass. */
export function createCatArchetype(
  params: AutoMovieArchetypeCat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
  return declareQuadrupedAnimal<never>({
    ...params,
    ...CAT_SPECIES,
    seed,
    cohort: "adult",
    rows: [{ ...CAT_SPECIES.cohorts.adult, key: "adult", fragments: () => [] }],
  });
}
