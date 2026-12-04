import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";

export function scale(
  a: readonly number[],
  n: number,
): AutoMovieVector3Tuple {
  return AutoMovieEngineSolidVector.scale(
    a as Readonly<AutoMovieVector3Tuple>,
    n,
  );
}
