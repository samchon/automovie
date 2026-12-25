import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit vector; a zero vector has no direction and is refused. */
export function humanSegmentFrameUnit(
  a: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    a,
  );
  if (unit === null) throw new Error("A segment axis has no direction");
  return unit;
}
