import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IAimedPoint } from "./IAimedPoint";
import { humanSite } from "./humanSite";

/** A reach between two measured prop origins, contact sites or sites of the performer's own body. */
export function aimedFrames(
  length: Context.IData<IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport>,
): { from: IAimedPoint; to: IAimedPoint } | undefined {
  const { reach } = length;
  if (typeof reach === "number" || reach.type !== "frames" ||
      (length.type === "aimed" &&
        typeof length.target !== "number")) return undefined;
  function point(target: Context.IData<Target>): IAimedPoint | undefined {
    if (target.type === "world")
      return { type: "world", frame: target.transform };
    if (target.type === "root")
      return target.entity ? { type: "prop", entity: target.entity } : undefined;
    if (target.type !== "site" || target.along) return undefined;
    if (target.entity)
      return { type: "prop", entity: target.entity, site: target.site };
    return humanSite(target.site)
      ? { type: "own", site: target.site }
      : undefined;
  }
  const from = point(reach.from), to = point(reach.to);
  return from && to && { from, to };
}
