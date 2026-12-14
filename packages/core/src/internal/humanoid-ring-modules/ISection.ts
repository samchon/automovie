import type {
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A section before its points: centre, the two half dimensions and, for a
 * section the module's axis does not square, its own plane normal.
 */
export interface ISection extends Omit<
  IAutoMovieResolveHumanoidRingModules.IRing,
  "points"
> {
  /*
   * The section plane's normal, Human frame; the module's axis when absent.
   */
  normal?: IAutoMovieVector3;
}
