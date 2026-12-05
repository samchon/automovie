import type { IAutoMovieMotionContactFreedom } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require directions and slide limits in the limb's rest frame. */
export function requireResolvedContactFreedom(
  freedom: IAutoMovieMotionContactFreedom | undefined,
): void {
  if (
    freedom?.type === "path" ||
    (freedom?.type === "slab" && freedom.of !== undefined)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: freedom.type === "path" ? "freedom.along" : "freedom.of",
      value: freedom.type === "path" ? freedom.along : freedom.of,
      reason: "this contact freedom needs its frame resolved in the limb",
      fix: "resolve the freedom with AutoMovieMotionHumanContactFreedom.prepareAt",
    });
}
