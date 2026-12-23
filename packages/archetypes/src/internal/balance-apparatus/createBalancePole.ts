import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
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
  const { id, location, ...fixed } = params;
  return declareBalancePole({
    family: "balancePole",
    units: BALANCE_POLE_UNITS,
    seed,
    fixed,
    limits: {
      ...(params.drop === undefined ? {} : {
        drop: { required: true, minimum: 0, maximum: null, unit: "m", source: "The ends hang below the hands." } as const,
      }),
      length: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured length of the installed apparatus." },
      diameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured diameter of the installed apparatus." },
      grip: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured grip of the installed apparatus." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the installed apparatus." },
      hand: { required: true, minimum: 0, maximum: "grip", open: "minimum", unit: "m", source: "Measured hand of the installed apparatus." },
    },
    // @todo Waits for geometry's relation between parts: both handholds lie wholly on
    // the pole and apart. It replaces this inequality and the bound by `grip`.
    constraints: [{
      terms: { length: 1, grip: -1, hand: -1 }, minimum: 0,
      reason: "Both handholds must fit entirely on the pole.",
    }],
  }, { id, location });
}
