import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { BALANCE_POLE_UNITS } from "./BALANCE_POLE_UNITS";
import { declareBalancePole } from "./declareBalancePole";

/** Declare a wire walker's balancing pole. */
export function createBalancePole(
  params: AutoMovieArchetypeBalancePole.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBalancePole.Affordance,
  AutoMovieArchetypeBalancePole.Dimension
> {
  const { id, location, colors, ...fixed } = params;
  return declareBalancePole({
    family: "balancePole",
    units: BALANCE_POLE_UNITS,
    seed,
    fixed,
    limits: {
      ...(params.drop === undefined ? {} : {
        drop: { required: true, minimum: 0, maximum: null, unit: "m", source: "The ends hang below the hands." } as const,
      }),
      ...authoredLimits<AutoMovieArchetypeBalancePole.Dimension>(BALANCE_POLE_UNITS, {
        length: "The pole reaches out to both sides.",
        diameter: "The hands close round the pole.",
        grip: "The two hands hold the pole apart.",
        mass: "The pole has a weight.",
      }),
      hand: { ...authoredLimit<AutoMovieArchetypeBalancePole.Dimension>("m", "The two hands lie beside each other."), maximum: "grip" },
    },
  }, { id, location, colors, drop: params.drop });
}
