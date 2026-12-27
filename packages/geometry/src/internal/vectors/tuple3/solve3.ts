import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { prepareSolve3 } from "./prepareSolve3";

/** Solve one system with the same determinant bound as a fixed basis. */
export function solve3(
  c0: Readonly<AutoMovieVector3Tuple>,
  c1: Readonly<AutoMovieVector3Tuple>,
  c2: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple | null {
  return prepareSolve3(c0, c1, c2)?.(b) ?? null;
}
