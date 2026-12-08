import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import { normalize } from "./normalize";

/** Normalize an X, Y, Z tuple with {@link normalize} into a fresh tuple. */
export function normalizeTuple(
  value: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  const result: IAutoMovieVector3 = normalize({
    x: value[0],
    y: value[1],
    z: value[2],
  });
  return [result.x, result.y, result.z];
}
