import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/**
 * A force applied at one point fixed in a humanoid bone's frame.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieHumanForceSiteBonePoint {
  /** Discriminant of the bone-point site. */
  type: "bone";

  /** The humanoid bone whose local frame holds the point. */
  bone: AutoMovieHumanoidBone;

  /** The application point in the bone's local frame, in metres. */
  point: IAutoMovieVector3;

  /** Never present: a bone-point site names no region. */
  region?: never;
}
