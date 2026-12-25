import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";

/** Each dimension uses metres or kilograms. */
export const SCENIC_STANDARD_UNITS: Readonly<
  Record<AutoMovieArchetypeScenicStandard.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  shaftDiameter: "m",
  headSpan: "m",
  faceDepth: "m",
  headEnd: "m",
  crossbarDiameter: "m",
  mass: "kg",
};
