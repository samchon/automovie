import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { SQUASH_COURT_REFERENCE } from "./SQUASH_COURT_REFERENCE";
import { SQUASH_COURT_UNITS } from "./SQUASH_COURT_UNITS";
import { declareSquashCourt } from "./declareSquashCourt";

/** Declare a squash court, the World Squash Federation's unless sizes are stated. */
export function createSquashCourtArchetype(
  params: AutoMovieArchetypeSquashCourt.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSquashCourt.Affordance,
  Dimension
> {
  return declareSquashCourt(
    withReference<Dimension>(
      {
        family: "squashCourt",
        units: SQUASH_COURT_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(SQUASH_COURT_UNITS, {
          mass: "Weigh the complete assembly in kilograms.",
        }),
        constraints: [
          {
            terms: { length: 1, short: -1 },
            minimum: 0,
            reason: "The short line lies on the floor.",
          },
          {
            terms: { front: 1, tin: -1 },
            minimum: 0,
            reason: "The tin ends below the front wall's out line.",
          },
        ],
      },
      SQUASH_COURT_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeSquashCourt.Dimension;
