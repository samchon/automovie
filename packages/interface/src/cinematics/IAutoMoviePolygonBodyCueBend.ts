import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMoviePolygonBodyCue } from "./IAutoMoviePolygonBodyCue";

/**
 * A bend of the visible branch about the current bone's origin.
 *
 * @todo Waits for the engine to turn any joint of any model. Then a track of
 *   that joint replaces this type.
 */
export interface IAutoMoviePolygonBodyCueBend
  extends IAutoMoviePolygonBodyCue.IBase {
  /** Bend the visible branch about the current bone's origin. */
  readonly kind: "bend";

  /** Final unit-quaternion turn in the current bone's local frame. */
  readonly rotation: IAutoMovieQuaternion;
}
