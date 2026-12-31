import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../../../templates/gym/AutoMovieArchetypeJumpRope";

/** Each skipping rope dimension's unit. */
export const JUMP_ROPE_UNITS: Readonly<
  Record<AutoMovieArchetypeJumpRope.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  stock: "m",
  separation: "m",
  reach: "m",
  halfSpan: "m",
  leg: "m",
  handleLength: "m",
  gripDiameter: "m",
  cord: "m",
  mass: "kg",
};
