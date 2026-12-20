import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/** Measurement units for free dimensions and catalogue figures. */
export const HANDHELD_DEVICE_UNITS: Readonly<
  Record<AutoMovieArchetypeDevice.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  depth: "m",
  mass: "kg",
};
