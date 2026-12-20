import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import type { ITentChoices } from "./ITentChoices";
import { TENT_BANDS } from "./TENT_BANDS";
import { TENT_UNITS } from "./TENT_UNITS";
import { declareTent } from "./declareTent";

/** Declare UNHCR's relief family tent. */
export function createTentArchetype(
  params: AutoMovieArchetypeTent.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTent.Affordance,
  AutoMovieArchetypeTent.Dimension
> {
  const { kind, id: _id, location: _location, ...fixed } = params;
  const draw: IAutoMovieModelDraw<
    AutoMovieArchetypeTent.Dimension,
    ITentChoices
  > = {
    family: "tent",
    units: TENT_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: { reliefFamily: { bands: TENT_BANDS.reliefFamily } },
      },
    },
  };
  return declareTent(draw, params);
}
