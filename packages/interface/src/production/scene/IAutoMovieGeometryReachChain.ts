import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * The joints that a reach question may move, and the point it brings near.
 *
 * Every joint from `base` to `end` turns inside its range. The rest of the body
 * keeps the pose of the asked second, and `base` keeps its place.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier replaces the bone names here.
 */
export interface IAutoMovieGeometryReachChain {
  /** First joint that turns. It is `end` itself or carries it. */
  base: AutoMovieHumanoidBone;

  /** Last joint that turns. */
  end: AutoMovieHumanoidBone;

  /**
   * The point to bring near, in metres in the frame of `end`, such as the tip
   * of a tool the hand holds. Omitted, the origin of `end`.
   */
  point?: IAutoMovieVector3;
}
