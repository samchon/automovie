import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit vector; a zero vector has no direction and is refused. */
export function humanSkeletonMathUnit(a: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(a);
  if (unit === null) throw new Error("A skeleton direction has no length");
  return unit;
}
