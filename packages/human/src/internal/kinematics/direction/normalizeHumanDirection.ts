import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit direction of the first three coordinates; a zero vector has no direction and is refused. */
export function normalizeHumanDirection(
  a: readonly number[],
): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit([
    a[0]!,
    a[1]!,
    a[2]!,
  ]);
  if (unit === null) throw new Error("An anatomical direction has no length");
  return unit;
}
