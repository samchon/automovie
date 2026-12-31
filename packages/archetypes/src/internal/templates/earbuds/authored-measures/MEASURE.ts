import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";

/** Relations over stated and drawn measures. The model compiler evaluates both in degrees for angles. */
export const MEASURE = {
  plus: (...terms: readonly Measure[]): Measure =>
    terms.length === 0 ? 0 : terms.reduce((left, right) => AutoMovieArchetypeMeasure.sum<string>([left, right])),
  less: (left: Measure, right: Measure): Measure => AutoMovieArchetypeMeasure.difference<string>(left, right),
  times: (left: Measure, right: Measure): Measure => AutoMovieArchetypeMeasure.product<string>([left, right]),
  over: (left: Measure, right: Measure): Measure => AutoMovieArchetypeMeasure.ratio<string>(left, right),
  least: (left: Measure, right: Measure): Measure => AutoMovieArchetypeMeasure.least<string>([left, right]),
  most: (left: Measure, right: Measure): Measure => AutoMovieArchetypeMeasure.greatest<string>([left, right]),
  root: (of: Measure): Measure => AutoMovieArchetypeMeasure.sqrt<string>(of),
  sine: (of: Measure): Measure => AutoMovieArchetypeMeasure.sin<string>(of),
  cosine: (of: Measure): Measure => AutoMovieArchetypeMeasure.cos<string>(of),
  arctangent: (of: Measure): Measure => AutoMovieArchetypeMeasure.atan<string>(of),
  arcsine: (of: Measure): Measure => AutoMovieArchetypeMeasure.asin<string>(of),
} as const;

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
