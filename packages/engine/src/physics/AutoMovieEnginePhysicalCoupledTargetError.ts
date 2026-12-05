import type { IAutoMoviePhysicalCoupledTargetFit } from "@automovie/interface";

/** A coupled target interval failed before the bake could complete. */
export class AutoMovieEnginePhysicalCoupledTargetError extends Error {
  /**
   * Keep the typed failure and state its step, group, kind and reason.
   *
   * A refusal's detail is appended.
   *
   * @param fit The failure at one sampled output interval.
   */
  public constructor(
    /** The interval's refusal or unconverged report, without target poses. */
    public readonly fit: IAutoMoviePhysicalCoupledTargetFit.IFailure,
  ) {
    super(
      `Physical coupled target fit at step ${fit.step} for "${fit.group}" ${fit.kind} (${fit.reason})` +
        (fit.kind === "refused" ? `: ${fit.detail}` : ""),
    );
    this.name = "AutoMoviePhysicalCoupledTargetError";
  }
}
