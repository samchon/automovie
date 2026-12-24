import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

export function barSite(
  contact: Base.ISupportContact<string>,
): IAutoMovieMotionFrameTargetSite | undefined {
  let target = contact.target;
  if (!target || "kind" in target) return undefined;
  while (target.type === "offset") target = target.of;
  return target.type === "site" && !target.along ? target : undefined;
}
