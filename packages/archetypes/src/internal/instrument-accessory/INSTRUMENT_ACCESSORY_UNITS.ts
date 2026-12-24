import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";

/** Units of every accessory's measurements. */
export const INSTRUMENT_ACCESSORY_UNITS: Readonly<
  Record<AutoMovieArchetypeInstrumentAccessory.Dimension, AutoMovieModelUnit>
> = {
  span: "m",
  drop: "m",
  width: "m",
  thickness: "m",
  neckWidth: "m",
  neckDrop: "m",
  lead: "m",
  cordDiameter: "m",
  hookRadius: "m",
  length: "m",
  mass: "kg",
};
