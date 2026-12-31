import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";

import type { M } from "./M";

/** Subtract authored measures from the first. */
export function minus(whole: M, ...parts: readonly M[]): M {
  return parts.reduce<M>(
    (left, right) => AutoMovieArchetypeMeasure.difference(left, right),
    whole,
  );
}
