import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { DUMBBELL_BANDS } from "./DUMBBELL_BANDS";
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
  const { handle, diameter, mass } = params;
  return declareDumbbell({
    family: "dumbbell",
    units: DUMBBELL_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { handle, diameter, mass },
    choices: {
      kind: {
        value: params.kind ?? "fixed",
        options: { fixed: { bands: DUMBBELL_BANDS.fixed } },
      },
    },
  }, params);
}
