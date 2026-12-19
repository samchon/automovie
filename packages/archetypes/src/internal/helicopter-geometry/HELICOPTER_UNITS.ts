import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";

/** The unit of each helicopter dimension. */
export const HELICOPTER_UNITS: Readonly<
  Record<AutoMovieArchetypeHelicopter.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  height: "m",
  rotor: "m",
  tailRotor: "m",
  mass: "kg",
};
