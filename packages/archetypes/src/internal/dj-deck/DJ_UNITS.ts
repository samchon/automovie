import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";

/** Units of the DJ deck measurements. */
export const DJ_UNITS: Readonly<
  Record<AutoMovieArchetypeDjDeck.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  platterDiameter: "m",
  platterHeight: "m",
  faderTravel: "m",
  knobDiameter: "m",
  knobTravel: "degrees",
  buttonSize: "m",
  buttonTravel: "m",
  mass: "kg",
};
