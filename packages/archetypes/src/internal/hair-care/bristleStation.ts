import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * Stations across a bristle field as shares of its span about the centre.
 * The count goes unchanged to the repeat. A single pin has no neighbours
 * and touches only its own diameter across the field.
 */
export function bristleStation(count: number) {
  const intervals = difference<never>(count, 1);
  const divisor = larger<never>(1, intervals);
  const span = quotient<never>(intervals, divisor);
  return {
    at: (index: number) =>
      quotient<never>(difference<never>(index, scaled<never>(0.5, intervals)), divisor),
    step: quotient<never>(span, divisor),
    span,
    width: <D extends string>(
      field: IAutoMovieModelDeclaration.IBind<number, D>,
      radius: IAutoMovieModelDeclaration.IBind<number, D>,
    ) => sum<D>(
      scaled<D>(span, field),
      scaled<D>(difference<never>(1, span), scaled<D>(2, radius)),
    ),
  };
}
