import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";

/**
 * A frame as it stood in the world some seconds ago.
 *
 * It goes along with the time, so whoever stands in it follows the same way later. Before
 * the bodies that place the frame have moved for that long, it is where they began. Nothing
 * that reads it moves these bodies.
 */
export interface IAutoMovieFrameDelayed {
  /** The variant. */
  readonly type: "delayed";

  /** The frame that is read. */
  readonly frame: IAutoMovieFrameReference;

  /** How long ago it is read, seconds, at least 0. */
  readonly seconds: IAutoMovieStagingNumber;
}
