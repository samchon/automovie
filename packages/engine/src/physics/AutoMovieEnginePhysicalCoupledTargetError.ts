import type { IAutoMoviePhysicalCoupledTargetFit } from "@automovie/interface";

import { describePhysicalCoupledTargetFailure } from "../internal/physical-coupled-targets-error/describePhysicalCoupledTargetFailure";

/** A coupled target interval failed before the bake could complete. */
export class AutoMovieEnginePhysicalCoupledTargetError extends Error {
  /**
   * Keep the typed failure and state its step, group, kind and reason.
   *
   * A refusal's detail is appended.
   *
   * @param fit Named failure at one sampled output interval.
   */
  public constructor(
    /** The interval's refusal or unconverged report, without target poses. */
    public readonly fit: IAutoMoviePhysicalCoupledTargetFit.IFailure,
  ) {
    super(describePhysicalCoupledTargetFailure(fit));
    this.name = "AutoMoviePhysicalCoupledTargetError";
  }
}
