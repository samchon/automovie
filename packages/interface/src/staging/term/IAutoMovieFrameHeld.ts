import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/**
 * A frame as it stands in the world at another instant.
 *
 * Where something places it anew at that very instant, the place before that counts. So a
 * frame that is held at the first instant of its body is where the body is stated to start.
 */
export interface IAutoMovieFrameHeld {
  /** The variant. */
  readonly type: "held";

  /** The frame that is read. */
  readonly frame: IAutoMovieFrameReference;

  /** When it is read. It may lie after the statement that uses it. */
  readonly at: IAutoMovieInstantReference;
}
