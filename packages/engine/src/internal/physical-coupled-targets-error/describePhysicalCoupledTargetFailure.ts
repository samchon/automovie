import type { IAutoMoviePhysicalCoupledTargetFit } from "@automovie/interface";

/** State a coupled target failure's step, group, kind, reason and detail. */
export function describePhysicalCoupledTargetFailure(
  fit: IAutoMoviePhysicalCoupledTargetFit.IFailure,
): string {
  return (
    `Physical coupled target fit at step ${fit.step} for "${fit.group}" ${fit.kind} (${fit.reason})` +
    (fit.kind === "refused" ? `: ${fit.detail}` : "")
  );
}
