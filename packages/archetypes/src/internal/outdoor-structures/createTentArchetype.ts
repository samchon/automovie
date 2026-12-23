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
    constraints: [
      {
        terms: { width: 1, cabinWidth: -1, canvas: -2 },
        minimum: 0,
        reason: "The inner tent stands between the outer tent's side walls.",
      },
      {
        terms: { base: 1, cabinLength: -1, canvas: -2 },
        minimum: 0,
        reason: "The inner tent stands between the outer tent's two ends.",
      },
      {
        terms: { centre: 1, cabinCentre: -1, canvas: -1 },
        minimum: 0,
        reason: "The inner roof hangs below the outer ridge.",
      },
      {
        terms: { wall: 1, cabinWall: -1, canvas: -1 },
        minimum: 0,
        reason: "The inner roof hangs below the outer eaves.",
      },
      {
        terms: { base: 1, ridge: -1 },
        minimum: 0,
        reason: "The vestibules lie beyond the ridge's two ends.",
      },
    ],
  };
  return declareTent(draw, params);
}
