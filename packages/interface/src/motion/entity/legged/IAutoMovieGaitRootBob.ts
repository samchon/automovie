/**
 * Vertical body-mass oscillation attached to a gait cycle.
 * `AutoMovieCoreMotionClip.prepareGaitMotion` evaluates
 * `center + amplitude * sin(2 * PI * cycle)` on local Y at each bake sample,
 * with identity rotation and scale; absent rootBob leaves the root unauthored.
 * The resulting clip linearly interpolates those root samples during playback.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieGaitRootBob {
  /** Finite signed peak displacement from center, in metres. */
  amplitude: number;

  /** Finite cycle offset in turns; normalized modulo one during synthesis. */
  phase: number;

  /** Finite neutral vertical translation, in metres. */
  center: number;
}
