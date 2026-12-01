import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";

/** A contact window of a prepared motion, as data. */
export interface IAutoMovieMotionHumanPreparedContact
  extends Omit<IAutoMovieMotionHumanContactWindow, "inHand"> {}
