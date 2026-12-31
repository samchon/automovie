import type { AutoMovieModelUnit } from "@automovie/interface";

const OVERHEAD_BIN_UNITS: Readonly<
  Record<
    | "width" | "height" | "depth" | "wall" | "bulge" | "mountHeight"
    | "latchWidth" | "latchHeight" | "latchDepth" | "latchTravel"
    | "doorTravel" | "mass",
    AutoMovieModelUnit
  >
> = {
  width: "m", height: "m", depth: "m", wall: "m", bulge: "m", mountHeight: "m",
  latchWidth: "m", latchHeight: "m", latchDepth: "m", latchTravel: "m",
  doorTravel: "degrees", mass: "kg",
};
const OVERHEAD_BIN_BUILD = { release: 0.7 } as const;
const OVERHEAD_BIN_COLORS = { body: "#d4d7dc", door: "#e2e5ea", latch: "#55595f" } as const;
const OVERHEAD_BIN_REFERENCE = {
  width: 0.9,
  height: 0.38,
  depth: 0.56,
  wall: 0.015,
  bulge: 0.08,
  mountHeight: 1.55,
  latchWidth: 0.08,
  latchHeight: 0.03,
  latchDepth: 0.012,
  latchTravel: 0.015,
  doorTravel: 95,
  mass: 18,
} as const;

export const OVERHEAD_BIN_CONSTANTS = { OVERHEAD_BIN_UNITS, OVERHEAD_BIN_BUILD, OVERHEAD_BIN_COLORS, OVERHEAD_BIN_REFERENCE };
