import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../../../templates/props/AutoMovieArchetypePresentationTools";

/** Units of the presentation tool measurements. */
export const PRESENTATION_UNITS: Readonly<
  Record<AutoMovieArchetypePresentationTools.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  tipLength: "m",
  capLength: "m",
  width: "m",
  bodyHeight: "m",
  feltThickness: "m",
  buttonDiameter: "m",
  buttonTravel: "m",
  mass: "kg",
};
