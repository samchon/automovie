import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One limb of the crawl: its contact part, its diagonal group and where it
 * stands from the pelvis.
 */
export interface ILimb {
  /**
   * The contact part at its end.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /**
   * Its phase in the stride cycle: 0 for the right hand and the left foot, one
   * half for the other pair.
   */
  phase: number;

  /**
   * Its end's stance from the pelvis in the crawl's frame (`+z` the travel),
   * metres.
   */
  stance: IAutoMovieVector3;

  /**
   * Its middle joint's hint from the end, in the same frame, metres.
   */
  bend: IAutoMovieVector3;
}
