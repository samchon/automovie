import type {
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Material contact and the displayed foot arriving at it.
 */
export interface IWalkStepFootInherited extends IAutoMovieMotionHumanWalkFoot.IFoot {
  /*
   * Contact offset in the entering foot's own frame, if declared.
   */
  contact?: IAutoMovieVector3;
  /*
   * Fixed world contact point, metres.
   */
  anchor: IAutoMovieVector3;
  /*
   * Foot socket that retains the anchor through the first stance.
   */
  socket: "heel" | "mtp";
}
