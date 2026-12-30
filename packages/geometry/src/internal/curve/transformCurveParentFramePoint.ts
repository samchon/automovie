import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

/**
 * Carry a bone-frame point into the world directly from the resolved frame map.
 *
 * Throws for an unknown bone or non-finite result.
 */
export function transformCurveParentFramePoint(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
  point: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined = frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  const r = frame.rotation;
  const t = frame.translationMm;
  const x: number = point[0];
  const y: number = point[1];
  const z: number = point[2];
  const wx: number = r[0][0] * x + r[0][1] * y + r[0][2] * z + t[0];
  const wy: number = r[1][0] * x + r[1][1] * y + r[1][2] * z + t[1];
  const wz: number = r[2][0] * x + r[2][1] * y + r[2][2] * z + t[2];
  if (!Number.isFinite(wx) || !Number.isFinite(wy) || !Number.isFinite(wz))
    throw new Error("Transformed curve point must remain finite");
  return [wx, wy, wz];
}
