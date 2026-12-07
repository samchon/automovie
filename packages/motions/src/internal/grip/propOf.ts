import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** The prop a gripped site lies on, refused for a site that names none. */
export function propOf(target: IAutoMovieMotionFrameTargetSite): string {
  if (target.entity !== undefined) return target.entity;
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "affordance",
    value: target.site,
    feasible: null,
    reason: "the site names no prop, so no affordance can be read",
    fix: "give the prop's subject as target.entity",
  });
}
