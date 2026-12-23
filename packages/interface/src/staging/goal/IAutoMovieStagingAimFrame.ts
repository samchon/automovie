import type { IAutoMovieStagingStiffness } from "../term/IAutoMovieStagingStiffness";
import type { IAutoMovieStagingVelocity } from "../IAutoMovieStagingVelocity";
import type { IAutoMovieDirections } from "../term/IAutoMovieDirections";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieTolerance } from "../term/IAutoMovieTolerance";

/** A frame at a place, with an attitude or a speed. */
export interface IAutoMovieStagingAimFrame {
  /** The variant. */
  readonly type: "frame";

  /** The frame in which the wish is stated. */
  readonly in: IAutoMovieFrameReference;

  /** The frame that shall be there. */
  readonly frame: IAutoMovieFrameReference;

  /** What is wanted in each direction. Absent, all six at 0. */
  readonly hold?: IAutoMovieDirections;

  /** Its speed relative to `in` and in the axes of `in`. Absent, any. */
  readonly velocity?: IAutoMovieStagingVelocity;

  /**
   * How hard it stands against being pushed away. Absent, the strength
   * and the mass of what bears it decide.
   */
  readonly stiffness?: IAutoMovieStagingStiffness;

  /** Its own tolerance. An absent member is the staging's. */
  readonly tolerance?: Partial<IAutoMovieTolerance>;

  /**
   * Greatest error of a wanted speed, metres per second. Required with
   * `velocity.linear`.
   *
   * @exclusiveMinimum 0
   */
  readonly speedTolerance?: number;

  /**
   * Greatest error of a wanted turning speed, degrees per second. Required with
   * `velocity.angular`.
   *
   * @exclusiveMinimum 0
   */
  readonly turnTolerance?: number;
}
