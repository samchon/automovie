import type { AutoMovieModelUnit } from "@automovie/interface";

const SECTIONAL_DOOR_BUILD = {
  panels: 4,
  joint: 0.004,
  radius: 0.3,
  track: 0.05,
  side: 0.01,
  handle: { above: 0.12, width: 0.16, height: 0.03, depth: 0.035 },
} as const;

const SECTIONAL_DOOR_COLORS = {
  panel: "#e2e0da",
  track: "#a9aeb4",
  handle: "#2b2d30",
} as const;

const SECTIONAL_DOOR_UNITS: Readonly<
  Record<"width" | "height" | "thickness" | "mass", AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  mass: "kg",
};

const SECTIONAL_DOOR_REFERENCE: Readonly<
  Record<"width" | "height" | "thickness" | "mass", number>
> = {
  width: 2.44,
  height: 2.13,
  thickness: 0.05,
  mass: 65,
};

/** Single-export static tables for `AutoMovieArchetypeSectionalDoor`. */
export const SECTIONAL_DOOR_CONSTANTS = {
  SECTIONAL_DOOR_BUILD,
  SECTIONAL_DOOR_COLORS,
  SECTIONAL_DOOR_UNITS,
  SECTIONAL_DOOR_REFERENCE,
};
