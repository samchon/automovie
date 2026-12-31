import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const AUTOWALK = { type: "web" as const, title: "EN 115 moving walkway planning guide", address: "https://www.kone.com/" as const };

const MOVING_WALKWAY_BUILD = { pitch: 0.4, turn: 0.25 } as const;
const MOVING_WALKWAY_SIDES = {
  skirt: { above: 0.25, thickness: 0.02, gap: 0.005 },
  balustrade: { thickness: 0.01, opacity: 0.3 },
} as const;
const MOVING_WALKWAY_COLORS = {
  landings: "#8a8f96",
  pallets: "#3a3f46",
  skirts: "#a7abb0",
  panels: "#b9cbd2",
  rails: "#111111",
} as const;
const MOVING_WALKWAY_UNITS: Readonly<
  Record<"length" | "width" | "handrail" | "plate" | "landing" | "railOffset" | "railDiameter" | "mass", AutoMovieModelUnit>
> = {
  length: "m", width: "m", handrail: "m", plate: "m", landing: "m", railOffset: "m", railDiameter: "m", mass: "kg",
};
const MOVING_WALKWAY_REFERENCE = {
  length: 10, width: 1.0, handrail: 0.9, plate: 0.05, landing: 1, railOffset: 0.1, railDiameter: 0.08, mass: 7500,
} as const;
const MOVING_WALKWAY_BANDS: Readonly<Partial<Record<keyof typeof MOVING_WALKWAY_UNITS, IAutoMovieModelBand>>> = {
  width: AutoMovieArchetypeDraw.band("m", 0.8, 1.4, AUTOWALK),
  handrail: AutoMovieArchetypeDraw.band("m", 0.9, 1.1, AUTOWALK),
  length: AutoMovieArchetypeDraw.band("m", 4, 100, AUTOWALK),
};

export const MOVING_WALKWAY_CONSTANTS = { MOVING_WALKWAY_BUILD, MOVING_WALKWAY_SIDES, MOVING_WALKWAY_COLORS, MOVING_WALKWAY_UNITS, MOVING_WALKWAY_REFERENCE, MOVING_WALKWAY_BANDS };
