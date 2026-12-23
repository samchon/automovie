import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";

/** Each jump pit dimension's unit. */
export const JUMP_PIT_UNITS: Readonly<
  Record<AutoMovieArchetypeJumpPit.Dimension, AutoMovieModelUnit>
> = {
  boardLength: "m",
  boardWidth: "m",
  boardDepth: "m",
  gap: "m",
  reach: "m",
  width: "m",
  sandDepth: "m",
  mass: "kg",
};
