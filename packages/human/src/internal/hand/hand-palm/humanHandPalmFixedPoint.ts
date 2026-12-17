import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Restore one exact three-coordinate tuple at the JSON boundary. */
export function humanHandPalmFixedPoint(
  value: readonly number[],
): AutoMovieVector3Tuple {
  if (value.length !== 3)
    throw new Error("A fixed contour point needs three coordinates");
  return [value[0]!, value[1]!, value[2]!];
}
