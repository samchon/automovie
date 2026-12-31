import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import type { AutoMovieGeometryCurveParentContext } from "../../geometry/curve/AutoMovieGeometryCurveParentContext";
import { restoreCurveTransform } from "./restoreCurveTransform";

/**
 * Carry a world point into a bone's frame.
 *
 * Throws for an unknown bone or a translation difference outside binary64.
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
  const t: Readonly<AutoMovieVector3Tuple> = frame.translationMm;
  // An overriding operation need not be linear, so its operand is not scaled.
  return context.inverseDirection(
    bone,
    restoreCurveTransform(
      point[0] - t[0],
      point[1] - t[1],
      point[2] - t[2],
      1,
      "Transformed curve point must remain finite",
    ),
  );
}
