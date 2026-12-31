import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";

import type { M } from "./M";

/** Divide authored terms as a quotient. */
export function quotient(numerator: M, denominator: M): M {
  return AutoMovieArchetypeMeasure.ratio(numerator, denominator);
}
