import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "./difference";
import { quotient } from "./quotient";
import { sum } from "./sum";

/** Relations over stated and drawn measures. The model compiler evaluates both in degrees for angles. */
export const MEASURE = {
  plus: (...terms: readonly Measure[]): Measure =>
    terms.length === 0 ? 0 : terms.reduce((left, right) => sum(left, right)),
  less: difference<string>,
  times: (left: Measure, right: Measure): Measure => ({ operator: "*", left, right }),
  over: quotient<string>,
  least: (left: Measure, right: Measure): Measure => ({ operator: "min", left, right }),
  most: (left: Measure, right: Measure): Measure => ({ operator: "max", left, right }),
  root: (of: Measure): Measure => ({ function: "sqrt", of }),
  sine: (of: Measure): Measure => ({ function: "sin", of }),
  cosine: (of: Measure): Measure => ({ function: "cos", of }),
  arctangent: (of: Measure): Measure => ({ function: "atan", of }),
  arcsine: (of: Measure): Measure => ({ function: "asin", of }),
} as const;

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
