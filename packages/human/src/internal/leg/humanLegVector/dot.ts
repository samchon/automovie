import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function dot(a: readonly number[], b: readonly number[]): number {
  return AutoMovieEngineSolidVector.dot(
    a as Readonly<AutoMovieVector3Tuple>,
    b as Readonly<AutoMovieVector3Tuple>,
  );
}
