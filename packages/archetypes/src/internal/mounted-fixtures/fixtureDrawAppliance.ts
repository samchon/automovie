import type { AutoMovieArchetypeAppliance } from "../../architecture/interior/AutoMovieArchetypeAppliance";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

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
