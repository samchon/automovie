import type { AutoMovieModelUnit, IAutoMovieModelOption } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const MEASURED_LENGTH = { required: true, minimum: 0, open: "minimum", maximum: null, unit: "m", source: "Measured 18 inch cone dimensions" } as const;

const TRAFFIC_CONE_UNITS: Readonly<Record<"base" | "baseHeight" | "foot" | "height" | "mass" | "tip" | "wall", AutoMovieModelUnit>> = {
  base: "m", baseHeight: "m", foot: "m", height: "m", mass: "kg", tip: "m", wall: "m",
};
const TRAFFIC_CONE_MODELS = {
  "cone 18 in": {
    figures: { height: 18 * AutoMovieArchetypeUnits.INCH },
    limits: {
      mass: { ...MEASURED_LENGTH, unit: "kg", source: "Weighed 18 inch cone" },
      base: MEASURED_LENGTH,
      foot: { ...MEASURED_LENGTH, maximum: "base" },
      tip: { ...MEASURED_LENGTH, maximum: "foot", open: "both" },
    },
  },
  "cone 28 in": {
    figures: {
      height: 28 * AutoMovieArchetypeUnits.INCH,
      base: 13.4 * AutoMovieArchetypeUnits.INCH,
      foot: 9.8 * AutoMovieArchetypeUnits.INCH,
      tip: 2.1 * AutoMovieArchetypeUnits.INCH,
      mass: 7 * AutoMovieArchetypeUnits.POUND,
    },
  },
} as const satisfies Readonly<Record<string, IAutoMovieModelOption<keyof typeof TRAFFIC_CONE_UNITS>>>;
const TRAFFIC_CONE_REFERENCE = {
  "cone 18 in": { baseHeight: 0.025, base: 0.27, foot: 0.19, tip: 0.05, mass: 1.4 },
  "cone 28 in": { baseHeight: 0.025 },
} as const;

export const TRAFFIC_CONE_CONSTANTS = { TRAFFIC_CONE_UNITS, TRAFFIC_CONE_MODELS, TRAFFIC_CONE_REFERENCE };
