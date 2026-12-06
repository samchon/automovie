import type {
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/**
 * One foot's trajectory: its leg row, its bearing windows and its placement
 * reader.
 */
export interface IDanceFootworkFoot {
  /**
   * The leg row placing the foot.
   */
  primitive: IAutoMovieMotionHumanPrimitive;

  /**
   * The bearing dwells as contact windows.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];

  /**
   * The foot's placement at an action second.
   *
   * @param t Action seconds.
   * @returns The placement.
   */
  placed(t: number): IAutoMovieMotionHumanFoot.IPlacement;
}
