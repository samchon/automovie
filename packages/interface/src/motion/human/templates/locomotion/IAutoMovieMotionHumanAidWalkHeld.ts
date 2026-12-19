import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanAidWalk } from "./IAutoMovieMotionHumanAidWalk";

/** A single-grip aid that swings with the opposite step. */
export interface IAutoMovieMotionHumanAidWalkHeld
  extends IAutoMovieMotionHumanAidWalk.ICommon {
  /** The single-grip aid. */
  kind: IAutoMovieMotionHumanAidWalk.HeldKind;

  /**
   * The hand that closes on the aid, on the side of the foot that steps second;
   * the hand on the side of the foot behind as the walk is entered when absent.
   */
  hand?: AutoMovieHumanSide;
}
