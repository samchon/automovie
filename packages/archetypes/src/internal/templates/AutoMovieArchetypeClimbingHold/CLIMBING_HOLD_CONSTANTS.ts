import type { AutoMovieModelUnit } from "@automovie/interface";

const CLIMBING_HOLD_COLOR = "#1a8a86";
const CLIMBING_HOLD_UNITS: Readonly<Record<"width" | "rise" | "depth" | "mass", AutoMovieModelUnit>> = { width: "m", rise: "m", depth: "m", mass: "kg" };
const CLIMBING_HOLD_REFERENCE = { width: 0.14, rise: 0.045, depth: 0.11, mass: 0.6 } as const;

export const CLIMBING_HOLD_CONSTANTS = { CLIMBING_HOLD_COLOR, CLIMBING_HOLD_UNITS, CLIMBING_HOLD_REFERENCE };
