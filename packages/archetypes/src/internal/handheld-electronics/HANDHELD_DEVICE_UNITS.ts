import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { HandheldDeviceDimension } from "./HandheldDeviceDimension";

/** Measurement units for free dimensions and catalogue figures. */
export const HANDHELD_DEVICE_UNITS: Readonly<
  Record<HandheldDeviceDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  mass: "kg",
};
