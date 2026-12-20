import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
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
  const length = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m",
    source: "Measured handle dimensions.",
  } as const;
  return declareDumbbell({
    family: "dumbbell",
    units: DUMBBELL_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { handle, diameter, mass, squat },
    limits: {
      handle: length, diameter: length,
      mass: { ...length, unit: "kg", source: "Complete dumbbell mass." },
      squat: { ...length, unit: "", source: "Measured head thickness per radius." },
    },
    choices: {
      kind: {
        value: params.kind ?? "fixed",
        options: { fixed: {} },
      },
    },
  }, params);
}
