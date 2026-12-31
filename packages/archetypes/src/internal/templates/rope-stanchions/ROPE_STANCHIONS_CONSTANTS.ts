import type { AutoMovieModelUnit } from "@automovie/interface";

/** Dimension units of two rope stanchions. */
const ROPE_STANCHIONS_UNITS: Readonly<
  Record<"base" | "height" | "length" | "mass" | "plate" | "post" | "ropeDiameter" | "sag", AutoMovieModelUnit>
> = {
  base: "m",
  height: "m",
  length: "m",
  mass: "kg",
  plate: "m",
  post: "m",
  ropeDiameter: "m",
  sag: "m",
};

/** Reference measurements of two rope stanchions in metres and kilograms. */
const ROPE_STANCHIONS_REFERENCE = {
  length: 1.8288,
  height: 1.016,
  post: 0.06985,
  base: 0.3683,
  ropeDiameter: 0.0381,
  plate: 0.03,
  mass: 20,
} as const;

export const ROPE_STANCHIONS_CONSTANTS = { ROPE_STANCHIONS_UNITS, ROPE_STANCHIONS_REFERENCE };
