import type { IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

export function readCurveParentFrame(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
): IAutoMovieCurveHierarchyFrame64 {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  return structuredClone(frame);
}
