import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";

/** Each dimension's unit, which any model's figure for it shares. */
export const KEYBOARD_HARDWARE_UNITS: Readonly<
  Record<AutoMovieArchetypeKeyboard.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
  closedHeight: "m",
  lidThickness: "m",
  lidMass: "kg",
  opening: "degrees",
  margin: "m",
};
