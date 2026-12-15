import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTransitionRack } from "../../sport/equipment/AutoMovieArchetypeTransitionRack";

/** Units of each transition rack dimension. */
export const TRANSITION_RACK_UNITS: Readonly<
  Record<
    AutoMovieArchetypeTransitionRack.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  height: "m",
  mass: "kg",
};
