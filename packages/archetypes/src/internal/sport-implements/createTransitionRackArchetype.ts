import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { TRANSITION_RACK_UNITS } from "./TRANSITION_RACK_UNITS";
import { declareTransitionRack } from "./declareTransitionRack";

/** Declare one bay of a triathlon transition rack. */
export function createTransitionRackArchetype(
  params: AutoMovieArchetypeTransitionRack.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTransitionRack.Affordance,
  AutoMovieArchetypeTransitionRack.Dimension
> {
  return declareTransitionRack({
    family: "transitionRack",
    units: TRANSITION_RACK_UNITS,
    seed,
    limits: {
      length: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure length in metres." },
      height: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure height in metres." },
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
  }, params);
}
