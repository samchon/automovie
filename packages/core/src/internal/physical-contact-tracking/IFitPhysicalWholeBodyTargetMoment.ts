import type { IAutoMovieFitPhysicalWholeBodyTarget } from "@automovie/interface";

/**
 * What a moment of it reads.
 */
export interface IFitPhysicalWholeBodyTargetMoment
  extends Pick<
    IAutoMovieFitPhysicalWholeBodyTarget.IInput,
    "targets" | "goal"
  > {
  support: Pick<
    IAutoMovieFitPhysicalWholeBodyTarget.IInput["support"],
    "point" | "normal"
  >;
}
