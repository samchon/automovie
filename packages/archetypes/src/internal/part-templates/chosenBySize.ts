import type { AutoMovieModelUnit, IAutoMoviePartUse } from "@automovie/interface";

import type { IStandingBodies } from "./IStandingBodies";
import { zeroOrMore } from "./zeroOrMore";

/**
 * What the use of a part states so that one size of it decides which of its clauses stand.
 *
 * @param choice The axis that the clauses of the part ask for, its options at zero and above, and
 *   the size that decides, by a name that no size of the part has.
 */
export function chosenBySize(choice: {
  readonly family: string;
  readonly axis: string;
  readonly zero: string;
  readonly more: string;
  readonly dimension: string;
  readonly unit: AutoMovieModelUnit;
  readonly size: IStandingBodies.Measure;
  readonly source: string;
}): Pick<IAutoMoviePartUse, "draw" | "bindings"> {
  const { family, axis, zero, more, dimension, unit, size, source } = choice;
  return {
    bindings: { [dimension]: size },
    draw: {
      family,
      units: { [dimension]: unit },
      unseeded: "midpoint",
      choices: { [axis]: zeroOrMore(dimension, unit, { zero, more }, source) },
    },
  };
}
