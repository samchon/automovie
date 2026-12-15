import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSpacecraft } from "../../vehicles/air/AutoMovieArchetypeSpacecraft";

/** Units of the controlled dimensions and derived mass. */
export const SPACECRAFT_UNITS: Readonly<
  Record<AutoMovieArchetypeSpacecraft.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  cabinHeight: "m",
  hatchWidth: "m",
  hatchHeight: "m",
  walkwayLength: "m",
  mass: "kg",
};
