import type { IAutoMovieEnvironmentSight } from "@automovie/interface";

import type { environmentSight } from "./environmentSight";

export function judgeDemand(
  demand: IAutoMovieEnvironmentSight,
  bounds: { readonly min: number; readonly max: number },
): environmentSight.Verdict {
  if (demand.bound === "at-least") {
    if (bounds.min >= demand.share) return "met";
    if (bounds.max < demand.share) return "broken";
    return "undecided";
  }
  if (bounds.max <= demand.share) return "met";
  if (bounds.min > demand.share) return "broken";
  return "undecided";
}
