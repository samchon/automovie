import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { createBaseballBatArchetype } from "../stage-prop-geometry/createBaseballBatArchetype";
import { createPracticeBatonArchetype } from "../stage-prop-geometry/createPracticeBatonArchetype";

/** Reads a saved club recipe using its canonical producer. */
export function createClubArchetype(
  params: AutoMovieArchetypeClub.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClub.Affordance,
  AutoMovieArchetypeClub.Dimension
> {
  switch (params.kind) {
    case "bat":
      return createBaseballBatArchetype(params, seed);
    case "baton":
      return createPracticeBatonArchetype(params, seed);
  }
}
