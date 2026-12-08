import type {
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * The displayed result and scalar reports of one key fit.
 */
export interface IFitted {
  /**
   * The canonical pose after all coupled limb and digit fits.
   */
  pose: IAutoMoviePose;

  /**
   * The displayed wrist frame, world metres and rest-relative rotation.
   */
  shown: IAutoMovieMotionHumanHand.IWrist;

  /**
   * The wrist's position error plus the hand's rotation error carried as an arc
   * over the hand's length, millimetres.
   */
  miss: number;

  /**
   * The elbow's turn from the hint about the shoulder-to-wrist line, degrees.
   */
  departure: number;

  /**
   * The key's own judgement, or zero when it declares none.
   */
  judged: number;
}
