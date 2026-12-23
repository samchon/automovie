import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/** A frame as it stands in the world at another instant. */
export interface IAutoMovieFrameHeld {
  /** The variant. */
  readonly type: "held";

  /** The frame that is read. */
  readonly frame: IAutoMovieFrameReference;

  /** When it is read. It may lie after the statement that uses it. */
  readonly at: IAutoMovieInstantReference;
}
