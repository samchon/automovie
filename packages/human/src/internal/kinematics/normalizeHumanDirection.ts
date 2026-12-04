import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Divide the first three coordinates by their Euclidean norm in anatomical geometry. */
export function normalizeHumanDirection(
  value: readonly number[],
): AutoMovieVector3Tuple {
  const length = Math.hypot(value[0]!, value[1]!, value[2]!);
  return [value[0]! / length, value[1]! / length, value[2]! / length];
}
