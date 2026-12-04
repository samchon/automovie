import { normalize } from "./normalize";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Normalize a Cartesian tuple in X, Y, Z order.
 *
 * Return a fresh unit tuple or a fresh zero tuple for a zero input. The
 * vector normalizer supplies the same scaling for extreme finite components.
 */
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
