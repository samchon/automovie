import type { IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";

/**
 * Copy a bone's hierarchy frame.
 *
 * Throws for an unknown bone.
 */
export function readCurveParentFrame(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
): IAutoMovieCurveHierarchyFrame64 {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  const [x, y, z] = frame.rotation;
  return {
    bone: frame.bone,
    parent: frame.parent,
    rotation: [[...x], [...y], [...z]],
    translationMm: [...frame.translationMm],
  };
}
