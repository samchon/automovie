import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../../../../templates/props/AutoMovieArchetypeHandFan";

/** Units of every hand fan measurement. */
export const HAND_FAN_UNITS: Readonly<
  Record<AutoMovieArchetypeHandFan.Dimension, AutoMovieModelUnit>
> = {
  ribs: "",
  radius: "m",
  ribWidth: "m",
  leafWidth: "m",
  thickness: "m",
  openAngle: "degrees",
  stickLength: "m",
  handleLength: "m",
  handleDiameter: "m",
  bladeRadius: "m",
  mass: "kg",
};
