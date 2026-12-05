import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

/**
 * Units of the recorded appliance dimensions.
 */
export const fixtureDrawAppliance: Readonly<
  Record<
    AutoMovieArchetypeAppliance.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  width: "m",
  depth: "m",
  pullHeight: "m",
  cavityHeight: "m",
  cavityWidth: "m",
  cavityDepth: "m",
  door: "m",
  mass: "kg",
};
