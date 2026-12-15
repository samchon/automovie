import type { IAutoMovieMotionHumanDefault } from "./IAutoMovieMotionHumanDefault";

/**
 * A default linear in a load's mass between two measured points and clamped
 * at both: a lighter load than `from` takes `from`'s value, a heavier one than
 * `to` takes `to`'s.
 */
export interface IAutoMovieMotionHumanDefaultLoadScaling {
  /** The variant. */
  type: "load";

  /** The lighter measured point. */
  from: IAutoMovieMotionHumanDefault.IPoint;

  /** The heavier measured point. */
  to: IAutoMovieMotionHumanDefault.IPoint;
}
