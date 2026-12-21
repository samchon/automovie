import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPhasesTransport,
} from "@automovie/interface";

/** A reach between two measured prop origins or contact sites. */
export function aimedFrames(length: Context.IData<IAutoMovieMotionHumanPhasesAimed | IAutoMovieMotionHumanPhasesTransport>) {
  const { reach } = length;
  if (typeof reach === "number" || reach.type !== "frames" ||
      (length.type === "aimed" && typeof length.target !== "number")) return;
  const { from, to } = reach;
  function point(target: typeof from) {
    if (target.type === "world") return { frame: target.transform };
    if ((target.type !== "root" && target.type !== "site") || !target.entity ||
        (target.type === "site" && target.along)) return;
    return { entity: target.entity, site: target.type === "site" ? target.site : undefined };
  }
  const a = point(from), b = point(to);
  if (a && b) return { from: a, to: b };
}
