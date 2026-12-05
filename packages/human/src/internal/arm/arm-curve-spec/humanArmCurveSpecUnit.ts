import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Unit vector; throws on a zero vector instead of substituting one. */
export function humanArmCurveSpecUnit(a: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
  const unit: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(a);
  if (unit === null) throw new Error("Zero direction in an arm frame");
  return unit;
}
