import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "./difference";
import { scaled } from "./scaled";
import { sum } from "./sum";

type Measure = IAutoMovieModelDeclaration.IExpression<never>;

/** Declare the bounds of authored outline coordinates or keypad indices. */
export function declaredSpan(values: readonly number[]): {
  readonly minimum: Measure;
  readonly middle: Measure;
  readonly length: Measure;
} {
  const [first = 0, ...others] = values;
  const bound = (operator: "min" | "max") =>
    others.reduce<Measure>((left, right) => ({ operator, left, right }), first);
  const minimum = bound("min");
  const maximum = bound("max");
  return {
    minimum,
    middle: scaled<never>(0.5, sum<never>(minimum, maximum)),
    length: difference<never>(maximum, minimum),
  };
}
