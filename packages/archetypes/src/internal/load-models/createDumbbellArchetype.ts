import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { DUMBBELL_UNITS } from "./DUMBBELL_UNITS";
import { declareDumbbell } from "./declareDumbbell";

/** Declare a dumbbell. */
export function createDumbbellArchetype(
  params: AutoMovieArchetypeDumbbell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDumbbell.Affordance,
  AutoMovieArchetypeDumbbell.Dimension
> {
  const { handle, diameter, mass, squat } = params;
  return declareDumbbell(
    {
      family: "dumbbell",
      units: DUMBBELL_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: { handle, diameter, mass, squat },
      limits: authoredLimits(DUMBBELL_UNITS, {
        handle: "A hand fits between the heads.",
        diameter: "The hand closes round the handle.",
        mass: "The dumbbell has a weight.",
        squat: "A head has a thickness.",
      }),
    },
    params,
  );
}
