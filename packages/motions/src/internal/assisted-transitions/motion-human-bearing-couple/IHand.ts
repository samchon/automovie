import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanBearing,
} from "@automovie/interface";

/**
 * A bearer's hand: its hold, the borne region it grips where it grips one,
 * whether the other hand grips none, and what the key says it grips.
 */
export interface IHand {
  side: AutoMovieHumanSide;
  hold: IAutoMovieMotionHumanCarried.IHold | null;
  held: IAutoMovieMotionHumanCarriedCouplingPose.IGrip | null;
  freeOther: boolean;
  grip: IAutoMovieMotionHumanBearing.ICoupleGrip | undefined;
}
