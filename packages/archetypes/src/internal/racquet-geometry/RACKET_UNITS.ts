import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/** Each racket dimension's unit. */
export const RACKET_UNITS: Readonly<
  Record<AutoMovieArchetypeRacket.Dimension, AutoMovieModelUnit>
> = {
  thickness: "m",
  rimWidth: "m",
  neckRadius: "m",
  length: "m",
  headWidth: "m",
  headLength: "m",
  headArea: "m2",
  ruleWidth: "m",
  ruleLength: "m",
  handleLength: "m",
  gripDiameter: "m",
  gripCircumference: "m",
  mass: "kg",
  stringGauge: "m",
  shoulderAngle: "degrees",
  rubberThickness: "m",
  holeDiameter: "m",
  holePitch: "m",
};
