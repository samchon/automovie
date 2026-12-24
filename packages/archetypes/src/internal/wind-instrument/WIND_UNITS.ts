import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";

/** Units of the wind instrument measurements. */
export const WIND_UNITS: Readonly<
  Record<AutoMovieArchetypeWindInstrument.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  keyDiameter: "m",
  keyTravel: "m",
  bodyLength: "m",
  bodyDiameter: "m",
  neckDiameter: "m",
  neckLength: "m",
  bellDiameter: "m",
  bellLength: "m",
  tubeDiameter: "m",
  valveDiameter: "m",
  valveHeight: "m",
  valveSpacing: "m",
  valveTravel: "m",
  mass: "kg",
};
