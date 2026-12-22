import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { QuadrupedProportion } from "./QuadrupedProportion";

/** A length of the body in metres, its fractions taken of `withers`. */
export function measureQuadruped(
  length: QuadrupedProportion,
  withers: number,
): IAutoMovieModelDeclaration.IBind<number, string> {
  return typeof length === "number" ? length * withers : length;
}
