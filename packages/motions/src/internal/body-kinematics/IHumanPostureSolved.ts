import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/**
 * A completed cold fit: the assembly it ran on and what it returned.
 */
export interface IHumanPostureSolved {
  /**
   * The assembly the fit ran on.
   */
  assembled: IAutoMovieMotionHumanPosture.IAssembled;

  /**
   * What `prepareFitHumanPosture` returned for that assembly's own goals, with no
   * nearby seed.
   */
  seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
}
