import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";

type Measure<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/** The chordwise offset that seats a shoulder corner at the guard after the blade leans back. */
export function swordShoulder<D extends string>(
  length: Measure<D>,
  setback: Measure<D>,
  z: Measure<D>,
): Measure<D> {
  return scaled<D>(
    { function: "tan", of: { function: "asin", of: quotient<D>(setback, length) } },
    scaled<D>(-1, z),
  );
}
