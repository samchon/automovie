import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePolygonBodyCue } from "./IAutoMoviePolygonBodyCue";

/** A release of the displayed branch from the pose at the cue. */
export interface IAutoMoviePolygonBodyCueDetach
  extends IAutoMoviePolygonBodyCue.IBase {
  /** Release the displayed branch from the pose at the cue. */
  readonly kind: "detach";

  /** Final unit-quaternion turn in shot-world axes about the release origin. */
  readonly rotation: IAutoMovieQuaternion;

  /** Final displacement of the release origin in shot-world metres. */
  readonly translation: IAutoMovieVector3;
}
