import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";

/** The units of the shuttlecock values a caller fixes or lets the draw choose. */
export const SHUTTLECOCK_UNITS: Readonly<
  Record<AutoMovieArchetypeShuttlecock.Dimension, AutoMovieModelUnit>
> = {
  corkDiameter: "m",
  corkHeight: "m",
  featherLength: "m",
  skirtDiameter: "m",
  quillCircle: "m",
  seatDepth: "m",
  rootWidth: "m",
  vaneLength: "m",
  vaneThickness: "m",
  vaneTipWidth: "m",
  mass: "kg",
  skirtMass: "kg",
};
