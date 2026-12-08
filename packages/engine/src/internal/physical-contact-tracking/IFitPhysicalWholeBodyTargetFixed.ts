import type { IAutoMovieFitPhysicalWholeBodyTarget } from "@automovie/interface";

/**
 * What a whole-body fit's preparation fixes.
 */
export interface IFitPhysicalWholeBodyTargetFixed
  extends Pick<
    IAutoMovieFitPhysicalWholeBodyTarget.IInput,
    "profile" | "bones" | "iterations" | "tolerance"
  > {
  support: Pick<
    IAutoMovieFitPhysicalWholeBodyTarget.IInput["support"],
    "bone" | "minimum" | "maximum"
  >;
}
