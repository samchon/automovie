import type { AutoMovieModelUnit } from "@automovie/interface";

const CROWD_BARRIER_COLORS = { frame: "#a7abb0" } as const;
const CROWD_BARRIER_UNITS: Readonly<Record<"height" | "length" | "mass" | "spacing" | "tube" | "foot" | "bottomRail" | "picket", AutoMovieModelUnit>> = {
  length: "m", height: "m", tube: "m", spacing: "m", foot: "m", bottomRail: "m", picket: "m", mass: "kg",
};
const CROWD_BARRIER_REFERENCE = { length: 2.286, height: 1.0922, tube: 0.0381, spacing: 0.1016, foot: 0.6, bottomRail: 0.15, picket: 0.016, mass: 13 } as const;

export const CROWD_BARRIER_CONSTANTS = { CROWD_BARRIER_COLORS, CROWD_BARRIER_UNITS, CROWD_BARRIER_REFERENCE };
