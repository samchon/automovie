import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function fixedPoint(value: readonly number[]): AutoMovieVector3Tuple {
  if (value.length !== 3)
    throw new Error("A fixed F1 point needs three coordinates");
  return [value[0]!, value[1]!, value[2]!];
}
