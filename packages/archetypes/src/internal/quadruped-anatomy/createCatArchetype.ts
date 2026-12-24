import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCat } from "../../models/animals/domestic/AutoMovieArchetypeCat";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAT_BODY_REFERENCE } from "./CAT_BODY_REFERENCE";
import { FELINE_JOINT_ANGLES } from "./FELINE_JOINT_ANGLES";
import { buildCatBody } from "./buildCatBody";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** One bare adult cat with paired ears and a measured bare mass. */
export function createCatArchetype(
  params: AutoMovieArchetypeCat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<CreateCohortQuadrupedAffordance> {
  const { withers, girth, headGirth, mass } = CAT_BODY_REFERENCE;
  return declareQuadrupedAnimal<never>({
    ...params,
    seed,
    family: "cat",
    angles: FELINE_JOINT_ANGLES,
    name: "Adult domestic cat",
    cohort: "adult",
    rows: [
      {
        key: "adult",
        withers,
        girth,
        girths: { head: headGirth },
        bareMass: mass,
        body: buildCatBody(),
        foot: "paw",
        fragments: () => [],
      },
    ],
  });
}
