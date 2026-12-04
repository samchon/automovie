import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function sub(
  a: readonly number[],
  b: readonly number[],
): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.sub(
    a as Readonly<AutoMovieVector3Tuple>,
    b as Readonly<AutoMovieVector3Tuple>,
  );
}
