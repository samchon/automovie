import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

/**
 * A contact and the shares it is open in.
 */
export interface IHumanSupportWindow {
  /** The share it opens at. */
  start: number;

  /** The share it closes at. */
  end: number;

  /** The contact. */
  contact: IAutoMovieMotionHumanEntryState.ISupport;
}
