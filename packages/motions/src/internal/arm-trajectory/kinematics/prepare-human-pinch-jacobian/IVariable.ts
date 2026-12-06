import type { AutoMovieClinicalAxis } from "@automovie/interface";

/** A coordinate in the pinch descent, ordered by its joint slot. */
export interface IVariable {
  digit: number;
  axis: AutoMovieClinicalAxis;
}
