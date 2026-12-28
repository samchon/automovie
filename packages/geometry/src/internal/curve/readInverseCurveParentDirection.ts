import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

/**
 * Rotate a world direction into a bone's frame.
 *
 * Throws for an unknown bone.
 */
export function readInverseCurveParentDirection(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
  vector: Readonly<AutoMovieVector3Tuple>,
  point = false,
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  const r: AutoMovieMatrix3Tuple.ReadonlyRows = frame.rotation;
  const x = point ? vector[0] - frame.translationMm[0] : vector[0];
  const y = point ? vector[1] - frame.translationMm[1] : vector[1];
  const z = point ? vector[2] - frame.translationMm[2] : vector[2];
  return [
    r[0][0] * x + r[1][0] * y + r[2][0] * z,
    r[0][1] * x + r[1][1] * y + r[2][1] * z,
    r[0][2] * x + r[1][2] * y + r[2][2] * z,
  ];
}
