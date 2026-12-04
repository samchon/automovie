import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { type AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import { CatBody, REFERENCE } from "./CatBody";

import {
  createCohortQuadruped,
  type Affordance,
} from "../quadruped-placement/createCohortQuadruped";

import { AutoMovieArchetypeCat } from "../../animals/AutoMovieArchetypeCat";

/** Build one bare adult domestic-cat prototype for ordinary walking shots. */
export function createCatArchetype(
  params: AutoMovieArchetypeCat.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  Affordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  return createCohortQuadruped({
    kind: "cat",
    name: (): string => "adult domestic cat prototype",
    names: ["adult"],
    choices: ["adult"],
    reference: "adult",
    references: { adult: REFERENCE },
    body: CatBody,
    params: { id: params.id, mass: params.mass, tempo: params.tempo },
    seed,
  });
}
