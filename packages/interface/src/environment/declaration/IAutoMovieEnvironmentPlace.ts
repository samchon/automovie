import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * Where an entry stands: `on * offset * turn * inverse(by)`, a product of frames.
 *
 * A place is stated once. An entry that should follow two others states one of
 * them here and leaves the other's fit to the compiler's checks.
 */
export interface IAutoMovieEnvironmentPlace {
  /**
   * Entry id followed by local anchor segments. Omit for the environment frame.
   */
  on?: readonly [entry: string, ...anchors: string[]];

  /** Shift along the axes of `on`, metres; none when absent. */
  offset?: IAutoMovieVector3;

  /** Turn in the frame of `on` after the shift; none when absent. */
  turn?: IAutoMovieQuaternion;

  /**
   * The entry's own anchor that comes to lie there, such as a seat or a lift's
   * stop; the content's origin when absent. Only content whose shape reads no
   * other entry takes it, because the anchor must be known before the place.
   */
  by?: readonly [string, ...string[]];
}
