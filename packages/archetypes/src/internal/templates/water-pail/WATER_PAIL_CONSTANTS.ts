import type { AutoMovieModelUnit } from "@automovie/interface";

/** Authored colours of a water pail / bucket. */
export const WATER_PAIL_COLORS = {
  body: "#9da4ab",
  bail: "#737a82",
  grip: "#a47449",
} as const;

/** Reference dimensions of a tapered water pail in metres, degrees and kilograms. */
export const WATER_PAIL_REFERENCE = {
  height: 0.28,
  topDiameter: 0.3,
  bottomDiameter: 0.22,
  wall: 0.004,
  floor: 0.005,
  bailRise: 0.17,
  bailWireDiameter: 0.006,
  gripLength: 0.1,
  gripDiameter: 0.02,
  earDrop: 0.015,
  bailSwing: 90,
  mass: 1.2,
} as const;

/** Unit of each water pail dimension. */
export const WATER_PAIL_UNITS: Readonly<Record<keyof typeof WATER_PAIL_REFERENCE, AutoMovieModelUnit>> = {
  height: "m",
  topDiameter: "m",
  bottomDiameter: "m",
  wall: "m",
  floor: "m",
  bailRise: "m",
  bailWireDiameter: "m",
  gripLength: "m",
  gripDiameter: "m",
  earDrop: "m",
  bailSwing: "degrees",
  mass: "kg",
};
