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
  if ((from.type !== "root" && from.type !== "site") || !from.entity ||
      (to.type !== "root" && to.type !== "site") || !to.entity ||
      (from.type === "site" && from.along) || (to.type === "site" && to.along)) return;
  return {
    from: { entity: from.entity, site: from.type === "site" ? from.site : undefined },
    to: { entity: to.entity, site: to.type === "site" ? to.site : undefined },
  };
}
