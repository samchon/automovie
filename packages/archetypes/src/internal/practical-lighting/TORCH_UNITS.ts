import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTorch } from "../../props/equipment/AutoMovieArchetypeTorch";

/** Units used by both recorded flashlight models. */
export const TORCH_UNITS: Readonly<
  Record<
    AutoMovieArchetypeTorch.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};
