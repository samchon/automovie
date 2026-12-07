import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One admitted rigid bar, with independently owned geometric observations.
 */
export interface IQuadrupedJointsBar {
  /**
   * Source cylindrical span, excluding the rounded ends, metres.
   */
  height: number;

  /**
   * Primitive-centre frame, admitted rigid and copied.
   */
  frame: IAutoMovieTransform;

  /**
   * Directed upper axis endpoint, source model metres.
   */
  from: IAutoMovieVector3;

  /**
   * Directed lower axis endpoint, source model metres.
   */
  to: IAutoMovieVector3;
}
