import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/** One axis of the frame points along the way and another one stays upright. */
export interface IAutoMovieStagingAttitudeAlong {
  /** The variant. */
  readonly type: "along";

  /** Unit axis of the frame that points forward. */
  readonly axis: IAutoMovieVector3;

  /** Unit axis of the frame that stays nearest to the way's own up direction. */
  readonly upright: IAutoMovieVector3;

  /**
   * Degrees to the left between the way and the axis, so that a body can face
   * elsewhere than it goes. Absent, 0.
   */
  readonly heading?: IAutoMovieStagingScalar;

  /**
   * Degrees about the forward axis, positive toward the outside of a turn to
   * the left. `balanced` leans until weight and turning press straight into
   * the support. Absent, 0.
   */
  readonly bank?: IAutoMovieStagingScalar | "balanced";

  /**
   * Whether the frame also turns, by the least turn, from up to the direction in which its
   * support pushes: along its acceleration less gravity. Speeding up, braking, turning and
   * bending up or down then all press straight into the support. Absent, it does not.
   */
  readonly balanced?: true;
}
