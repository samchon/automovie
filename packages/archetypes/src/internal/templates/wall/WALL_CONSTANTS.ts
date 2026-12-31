import type { AutoMovieModelUnit } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const WALL_FORMS = {
  full: { name: "wall", seat: false },
  low: { name: "low wall", seat: true },
} as const;

const WALL_MASONRY_MODULE: Readonly<{ length: number; height: number }> = {
  length: 16 * AutoMovieArchetypeUnits.INCH,
  height: 8 * AutoMovieArchetypeUnits.INCH,
};

const WALL_UNITS: Readonly<
  Record<"height" | "length" | "thickness" | "mass" | "fractureEnergy", AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
  fractureEnergy: "J",
};

const WALL_COLOR = "#d8d2c4";

/** Single-export static tables for `AutoMovieArchetypeWall`. */
export const WALL_CONSTANTS = {
  WALL_FORMS,
  WALL_MASONRY_MODULE,
  WALL_UNITS,
  WALL_COLOR,
};
