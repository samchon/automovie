import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";

/** Each of a bowling pin's dimensions by its unit. */
export const BOWLING_PIN_UNITS: Readonly<
  Record<AutoMovieArchetypeBowlingPin.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  baseDiameter: "m",
  bellyDiameter: "m",
  bellyHeight: "m",
  neckDiameter: "m",
  neckHeight: "m",
  headDiameter: "m",
  mass: "kg",
};
