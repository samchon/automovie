import type { AutoMovieModelUnit } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { FOOT, INCH } = AutoMovieArchetypeUnits;

const CROSSTIE_UNITS: Readonly<Record<"height" | "length" | "mass" | "width", AutoMovieModelUnit>> = { height: "m", width: "m", length: "m", mass: "kg" };
const CROSSTIE_COLORS = { tie: "#5b4636" } as const;
const CROSSTIE_SIZES = {
  section: { "7x9in": { height: 7 * INCH, width: 9 * INCH }, "6x8in": { height: 6 * INCH, width: 8 * INCH }, "7x8in": { height: 7 * INCH, width: 8 * INCH } },
  length: { "8ft6in": { length: 8.5 * FOOT }, "8ft": { length: 8 * FOOT }, "9ft": { length: 9 * FOOT } },
} as const;
const CROSSTIE_REFERENCE = { mass: 90 } as const;

export const CROSSTIE_CONSTANTS = { CROSSTIE_UNITS, CROSSTIE_COLORS, CROSSTIE_SIZES, CROSSTIE_REFERENCE };
