import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";

/**
 * A frame that travels a path at authored speeds.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationPath {
  /** The discriminator. */
  kind: "path";

  /**
   * The path's corners on the floor, world metres, at least two; `y` is not
   * read.
   *
   * @minItems 2
   */
  via: readonly IAutoMovieVector3[];

  /**
   * Its heading: along the path, or a fixed heading in degrees; along when
   * absent.
   */
  heading?: IAutoMovieMotionHumanFormation.HeadingInput;

  /** The film second it starts moving; 0 when absent. */
  start?: number;

  /**
   * Its cruising speed, metres per second, stopping at the path's end; or speed
   * marks, each the speed it changes to from a film second on, the last held
   * until it brakes to a stop at the end.
   */
  speed: IAutoMovieMotionHumanFormation.SpeedInput;

  /**
   * Its acceleration and braking, metres per second squared;
   * 2.68 when absent (a pedestrian's 1.34 m/s
   * over 0.5 s, Helbing and Molnar 1995), so a walk's speed is reached in
   * half a second.
   */
  acceleration?: number;

  /**
   * Metres of path over which its heading turns at each corner, half before
   * and half after; 1.5 when absent (about two
   * marching steps, provisional).
   */
  turn?: number;
}
