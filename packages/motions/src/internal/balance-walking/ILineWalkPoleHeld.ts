import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The held pole's contacts and the hands' goals in a hips frame.
 */
export interface ILineWalkPoleHeld {
  /**
   * Both hands' grips on the pole, the whole walk.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];

  /**
   * The arms' goals with the hips in a frame.
   * Parameter frame: The hips' floor frame at a second.
   * Returns: Both arms' limb goals.
   */
  limbs(
    frame: IAutoMovieMotionHumanFrame,
  ): IAutoMovieMotionHumanPosture["limbs"];
}
