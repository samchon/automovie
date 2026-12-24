import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTorch } from "../../models/props/equipment/AutoMovieArchetypeTorch";

/** Units used by the flashlight declaration. */
export const TORCH_UNITS: Readonly<
  Record<AutoMovieArchetypeTorch.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
  radius: "m",
  headDiameter: "m",
  headLength: "m",
  switchOffset: "m",
  switchTravel: "m",
  switchDiameter: "m",
};
