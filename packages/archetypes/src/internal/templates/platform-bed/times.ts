import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";

import type { M } from "./M";

/** Multiply authored measures. */
export function times(left: M, right: M): M {
  return AutoMovieArchetypeMeasure.product([left, right]);
}
