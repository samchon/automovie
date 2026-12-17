import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/**
 * The subject a verdict names for a target: its entity or prop, or that of the
 * target it derives from. A place in the world is named by its kind.
 */
export function nameConditionTarget(
  target: IAutoMovieMotionFrameTarget,
): string {
  if ("entity" in target && typeof target.entity === "string")
    return target.entity;
  if ("prop" in target && typeof target.prop === "string") return target.prop;
  if ("of" in target && "type" in target.of)
    return nameConditionTarget(target.of as IAutoMovieMotionFrameTarget);
  return target.type;
}
