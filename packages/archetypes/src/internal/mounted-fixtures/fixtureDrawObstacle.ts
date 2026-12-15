import type { AutoMovieArchetypeObstacle } from "../../architecture/structure/AutoMovieArchetypeObstacle";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Units of the recorded obstacle dimensions.
 */
export const fixtureDrawObstacle: Readonly<
  Record<
    AutoMovieArchetypeObstacle.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  height: "m",
  width: "m",
  top: "m",
  curb: "m",
  lowerFace: "m",
  tube: "m",
  spacing: "m",
  post: "m",
  base: "m",
  ropeDiameter: "m",
  mass: "kg",
  massPerMetre: "kg",
};
