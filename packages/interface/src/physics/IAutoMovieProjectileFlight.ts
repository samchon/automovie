import type { IAutoMovieProjectileDragInterval } from "./IAutoMovieProjectileDragInterval";
import type { IAutoMovieProjectileState } from "./IAutoMovieProjectileState";

/** A borrowed drag launch's reader of state and local Hermite intervals. */
export interface IAutoMovieProjectileFlight {
  /** The integration step, seconds. */
  step: number;

  /**
   * Whole-flight speed bound, m/s. In still air with positive drag this is the
   * larger of launch and terminal speed. With zero drag and zero gravity it
   * is the launch speed. With prescribed wind and positive drag, or with
   * zero drag and nonzero gravity, it is Infinity. Contact searches use a
   * finite-interval bound in those cases.
   */
  fastest: number;

  /**
   * Read the actual cubic interval containing a nonnegative flight time.
   *
   * Negative values select the first interval. The interval retains its
   * actual knot times even when its last knot follows the reader's horizon.
   * Keep the source projectile unchanged while using the reader.
   *
   * @param t Seconds since launch; negative times select the first
   *   interval.
   * @returns Actual adjacent knot times with fresh endpoint states.
   * @throws {RangeError} On an unbounded future time or a read beyond an
   *   explicitly bounded reader's horizon.
   */
  interval(t: number): IAutoMovieProjectileDragInterval;

  /**
   * The state at a second after the launch.
   *
   * Negative seconds return the launch state. A prepared portion reads its
   * stored interpolants. Unrestricted readers can integrate past that portion.
   * Keep the source projectile unchanged while using the reader.
   *
   * @param t Seconds since the launch; before it, the launch state.
   * @returns Fresh world-metre position and metres-per-second velocity.
   * @throws {RangeError} On an unbounded future time or a read beyond an
   *   explicitly bounded reader's horizon.
   */
  at(t: number): IAutoMovieProjectileState;
}
