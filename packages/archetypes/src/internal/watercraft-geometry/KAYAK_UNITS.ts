import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";

/** Units of the fixed hull, cockpit and mass figures. */
export const KAYAK_UNITS: Readonly<
  Record<AutoMovieArchetypeKayak.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  depth: "m",
  cockpitLength: "m",
  cockpitWidth: "m",
  mass: "kg",
};
