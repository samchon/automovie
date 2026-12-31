import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";

import type { M } from "./M";

/** Add authored measures without evaluating them. */
export function plus(...terms: readonly M[]): M {
  if (terms.length === 0) return 0;
  return terms.slice(1).reduce<M>(
    (left, right) => AutoMovieArchetypeMeasure.sum([left, right]),
    terms[0]!,
  );
}
