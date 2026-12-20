/**
 * Bound gap below which the iteration has converged, in metres.
 *
 * Penetration audits record nothing below this depth
 * (`AutoMovieMotionHumanAuditTangleMargin.NANOMETRE`).
 */
export const gjkConvergenceGap: number = 1e-9;
