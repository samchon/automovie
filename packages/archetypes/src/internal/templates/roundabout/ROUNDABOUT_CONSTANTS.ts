import type { AutoMovieModelUnit } from "@automovie/interface";

type Dimension =
  | "radius" | "height" | "deck" | "spindleRadius" | "inboard"
  | "barHeight" | "barDiameter" | "gripLength" | "barReach"
  | "mass" | "discMass";
type Colored = "spindle" | "platform" | "bar";

const ROUNDABOUT_COLORS: Readonly<Record<Colored, string>> = {
  spindle: "#555555",
  platform: "#3a86ff",
  bar: "#333333",
};

const ROUNDABOUT_UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  radius: "m", height: "m", deck: "m", spindleRadius: "m", inboard: "m",
  barHeight: "m", barDiameter: "m", gripLength: "m", barReach: "m",
  mass: "kg", discMass: "kg",
};

const ROUNDABOUT_REFERENCE = {
  height: 0.2,
  radius: 1.5,
  mass: 290,
  discMass: 235,
  spindleRadius: 0.06,
  deck: 0.03,
  inboard: 0.1,
  barHeight: 0.8,
  barDiameter: 0.03,
  gripLength: 0.2,
} as const satisfies Readonly<Record<Exclude<Dimension, "barReach">, number>>;

export const ROUNDABOUT_CONSTANTS = {
  colors: ROUNDABOUT_COLORS,
  units: ROUNDABOUT_UNITS,
  reference: ROUNDABOUT_REFERENCE,
};
