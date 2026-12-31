import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { QuadrupedProportion } from "./QuadrupedProportion";

/** A length of the body in metres, its fractions taken of `withers`. */
export function measureQuadruped(
  length: QuadrupedProportion,
  withers: IAutoMovieModelDeclaration.IBind<number, string>,
): IAutoMovieModelDeclaration.IBind<number, string> {
  return typeof length === "number" ? MEASURE.times(length, withers) : length;
}
