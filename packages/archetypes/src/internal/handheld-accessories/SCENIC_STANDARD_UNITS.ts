import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeScenicStandard } from "../../props/equipment/AutoMovieArchetypeScenicStandard";

/** Each dimension uses metres or kilograms. */
export const SCENIC_STANDARD_UNITS: Readonly<
  Record<AutoMovieArchetypeScenicStandard.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  shaftDiameter: "m",
  headSpan: "m",
  faceDepth: "m",
  mass: "kg",
};
