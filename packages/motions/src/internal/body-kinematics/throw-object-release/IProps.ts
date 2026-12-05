import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanThrowObjectForm } from "@automovie/interface";

/**
 * Who the release place is read for.
 */
export interface IProps {
  /**
   * The thrower.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The throwing hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The style.
   */
  style: IAutoMovieMotionHumanThrowObjectForm.Style;
}
