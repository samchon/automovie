import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Report an infeasible emitted cable or a missed underpass on the film clock.
 */
export function refuseRopeSkip(subject: string, t: number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "rope",
    value: { subject, seconds: t },
    reason,
    fix: "fit the cable to the performer and give both soles clearance",
  });
}
