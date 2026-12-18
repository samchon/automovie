import type { IAutoMovieMotionHumanGrip } from "@automovie/interface";

/** The part a hand works and the way it moves. */
export interface IHumanMechanism {
  /** The hand surface on the part. */
  surface: "indexTip" | "grip";

  /** How the part moves. */
  mechanism: IAutoMovieMotionHumanGrip.IMechanism;
}
