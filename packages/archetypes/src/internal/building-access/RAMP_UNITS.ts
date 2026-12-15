import type { AutoMovieArchetypeRamp } from "../../architecture/structure/AutoMovieArchetypeRamp";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * A ratio for `slope`, metres for `rise` and `width`, and kilograms for
 * `mass`.
 */
export const RAMP_UNITS: Readonly<Record<AutoMovieArchetypeRamp.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  slope: "",
  rise: "m",
  width: "m",
  mass: "kg",
};
