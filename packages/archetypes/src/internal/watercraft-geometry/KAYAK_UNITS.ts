import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";

/** Units of the kayak's dimensions. */
export const KAYAK_UNITS: Readonly<
  Record<AutoMovieArchetypeKayak.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  depth: "m",
  cockpitLength: "m",
  cockpitWidth: "m",
  mass: "kg",
  draft: "m",
  wall: "m",
  coaming: "m",
  seatWidth: "m",
  seatDepth: "m",
  seatHeight: "m",
  seatAstern: "m",
  backHeight: "m",
  footAhead: "m",
  footHeight: "m",
  footSpacing: "m",
  footTravel: "m",
  plateWidth: "m",
  plateHeight: "m",
  plateTilt: "degrees",
};
