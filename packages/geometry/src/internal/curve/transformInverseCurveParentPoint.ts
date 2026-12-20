import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import type { AutoMovieGeometryCurveParentContext } from "../../geometry/curve/AutoMovieGeometryCurveParentContext";

/**
 * Carry a world point into a bone's frame.
 *
 * Throws for an unknown bone.
 */
export function transformInverseCurveParentPoint(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  context: Pick<AutoMovieGeometryCurveParentContext, "inverseDirection">,
  bone: string,
  point: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  return context.inverseDirection(bone, [
    point[0] - frame.translationMm[0],
    point[1] - frame.translationMm[1],
    point[2] - frame.translationMm[2],
  ]);
}
