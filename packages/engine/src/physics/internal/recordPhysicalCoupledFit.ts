import type { IAutoMoviePhysicalCoupledTargetFit } from "@automovie/interface";

/*
 * Publish one converged report. A later report for the same step and group
 * replaces the earlier one, as a refit within the step does.
 */
export function recordPhysicalCoupledFit(
  fits: IAutoMoviePhysicalCoupledTargetFit.IConverged[],
  report: IAutoMoviePhysicalCoupledTargetFit.IConverged,
): void {
  const at: number = fits.findIndex(
    (fit: IAutoMoviePhysicalCoupledTargetFit.IConverged): boolean =>
      fit.step === report.step && fit.group === report.group,
  );
  fits.splice(at < 0 ? fits.length : at, 1, report);
}
