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
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  const r: AutoMovieMatrix3Tuple.ReadonlyRows = frame.rotation;
  const direction: AutoMovieVector3Tuple = [
    r[0][0] * vector[0] + r[1][0] * vector[1] + r[2][0] * vector[2],
    r[0][1] * vector[0] + r[1][1] * vector[1] + r[2][1] * vector[2],
    r[0][2] * vector[0] + r[1][2] * vector[1] + r[2][2] * vector[2],
  ];
  return direction;
}
