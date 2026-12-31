import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { carryCurvePoint } from "./carryCurvePoint";

/**
 * Carry a bone-frame point into the world directly from the resolved frame map.
 *
 * Throws for an unknown bone or a result outside binary64.
 */
export function transformCurveParentFramePoint(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
  point: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined = frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  return carryCurvePoint(
    frame.rotation,
    frame.translationMm,
    point,
    "Transformed curve point must remain finite",
  );
}
