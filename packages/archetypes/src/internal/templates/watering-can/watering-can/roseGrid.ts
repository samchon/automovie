import type { IAutoMovieCountedGroup } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

/** A centred square row of outlets in shares of the plate radius. */
export function roseGrid(rows: number, reach: number) {
  type Index = IAutoMovieCountedGroup.Index;
  const span = difference<never>(rows, 1);
  // A single central hole has zero offset and no interval to span.
  const unit = sum<never>(span, AutoMovieArchetypeMeasure.gt<never>(1, span));
  return (index: Index) => scaled<Index>(
    reach,
    quotient<Index>(difference<Index>(scaled<Index>(2, { dimension: index }), span), unit),
  );
}
