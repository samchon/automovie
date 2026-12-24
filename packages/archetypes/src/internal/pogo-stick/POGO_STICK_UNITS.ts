import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePogoStick } from "../../models/sport/equipment/AutoMovieArchetypePogoStick";

/** Units of the measurements. */
export const POGO_STICK_UNITS: Readonly<
  Record<AutoMovieArchetypePogoStick.Dimension, AutoMovieModelUnit>
> = {
  leg: "m",
  compression: "m",
  stemLength: "m",
  barrelDiameter: "m",
  shaftDiameter: "m",
  boreDiameter: "m",
  footHeight: "m",
  footDiameter: "m",
  handleWidth: "m",
  handleDiameter: "m",
  gripLength: "m",
  pedalLength: "m",
  pedalDepth: "m",
  pedalThickness: "m",
  mass: "kg",
};
