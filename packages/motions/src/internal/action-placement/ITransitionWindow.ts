import type {
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The blend on the entered action's own shares, and the roots at the cut.
 */
export interface ITransitionWindow {
  /** The share it starts at. */
  start: number;

  /** The share it ends at. */
  end: number;

  /** The entered action's contacts. */
  contacts: readonly IAutoMovieMotionHumanPreparedContact[];

  /** The root its source leaves. */
  sourceRoot: IAutoMovieVector3 | undefined;

  /** The root it enters with. */
  targetRoot: IAutoMovieVector3 | undefined;
}
