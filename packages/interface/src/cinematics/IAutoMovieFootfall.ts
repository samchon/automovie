import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * One foot touching down on the shot's clock: where and how fast a performer's
 * foot met the ground.
 *
 * `performShot` emits one per foot-plant run that a swing leads into, from the
 * performance's own stance record: the run's first sample is the touchdown, its
 * ground-snapped target is the point, and the foot's displacement over the
 * sample step before it is the velocity. A run that opens the clip, such as a
 * stance resumed from the previous beat, has no touchdown and emits none.
 *
 * @todo Waits for the engine to read named frames that a rig declares. Then
 *   those frames replace the fixed places of a body here.
 */
export interface IAutoMovieFootfall {
  /**
   * Identity within the shot, `footfall:<node>:<foot>:<time>` with the time as
   * the shot's interaction events format it.
   */
  id: string;

  /** Performing scene node whose foot touches down. */
  node: string;

  /** The foot bone that touches down. */
  foot: AutoMovieHumanoidBone;

  /** Shot-local second of touchdown: the stance run's first sample. */
  time: number;

  /** World-space contact point in metres: the stance run's plant target. */
  point: IAutoMovieVector3;

  /** World-space foot velocity at touchdown, metres per second. */
  velocity: IAutoMovieVector3;
}
