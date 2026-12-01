import type { IAutoMovieMotionHumanDescriptor } from "./IAutoMovieMotionHumanDescriptor";
import type { IAutoMovieMotionHumanTemplate } from "./IAutoMovieMotionHumanTemplate";

/**
 * One row of a domain's table: a template and its descriptor, as the grammar
 * registers them.
 *
 * @template P The template's parameters.
 */
export interface IAutoMovieMotionHumanRegistration<P extends object = object> {
  /** The template function. */
  template: IAutoMovieMotionHumanTemplate<P>;

  /** What the grammar reads before it prepares. */
  descriptor: IAutoMovieMotionHumanDescriptor<P>;
}
