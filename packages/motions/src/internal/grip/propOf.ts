import type { IAutoMovieMotionError, IAutoMovieMotionFrameTargetSite, IAutoMovieResult } from "@automovie/interface";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";


/** The prop a gripped site lies on, refused for a site that names none. */
export function propOf(target: IAutoMovieMotionFrameTargetSite): string {
  return requireHumanValidation(readGripProp(target));
}

/** Read the subject named by a gripped site. */
export function readGripProp(target: IAutoMovieMotionFrameTargetSite, filmTime?: number): IAutoMovieResult<string, IAutoMovieMotionError, null> {
  if (target.entity !== undefined) return { success: true, value: target.entity };
  return refuseHumanMotion({
    kind: "reach",
    axis: "affordance",
    value: target.site,
    feasible: null,
    reason: "the site names no prop, so no affordance can be read",
    fix: "give the prop's subject as target.entity",
  }, filmTime);
}
