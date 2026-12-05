import type { IAutoMovieVector3, IAutoMovieMotionHumanDefault, IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * A launch's arrival scatter: the offset of the arrival point, drawn once for
 * the occurrence, with the defaults and variation readings it took.
 */
export interface IScatter {
  shift: IAutoMovieVector3;
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}
