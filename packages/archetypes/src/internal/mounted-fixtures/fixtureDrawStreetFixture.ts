import type { AutoMovieArchetypeStreetFixture } from "../../architecture/structure/AutoMovieArchetypeStreetFixture";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Units of the recorded streetFixture dimensions.
 */
export const fixtureDrawStreetFixture: Readonly<
  Record<
    AutoMovieArchetypeStreetFixture.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  height: "m",
  diameter: "m",
  nozzleHeight: "m",
  pumperReach: "m",
  hoseReach: "m",
  base: "m",
  baseHeight: "m",
  head: "m",
  headHeight: "m",
  mass: "kg",
};
