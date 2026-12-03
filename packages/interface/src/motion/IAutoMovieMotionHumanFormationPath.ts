import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";

/** A frame that travels a path at authored speeds. */
export interface IAutoMovieMotionHumanFormationPath {
  /** The discriminator. */
  kind: "path";

  /**
   * The path's corners on the floor, world metres, at least two; `y` is not
   * read.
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
   * Its cruising speed, metres per second, stopping at the path's end
   * ({@link IAutoMovieMotionHumanGait} gives a walking crowd's: 1.5 m/s, a run
   * 3.4 m/s); or speed marks, each the speed it changes to from a film second
   * on, the last held until it brakes to a stop at the end.
   */
  speed: IAutoMovieMotionHumanFormation.SpeedInput;

  /**
   * Its acceleration and braking, metres per second squared;
   * `HumanFormation.ACCELERATION` when absent (2.68, a pedestrian's 1.34 m/s
   * over 0.5 s, Helbing and Molnar 1995), so a walk's speed is reached in
   * half a second.
   */
  acceleration?: number;

  /**
   * Metres of path over which its heading turns at each corner, half before
   * and half after; `HumanFormation.TURN` when absent (1.5 m, about two
   * marching steps, provisional).
   */
  turn?: number;
}
