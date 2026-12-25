import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagedEvent } from "../../staging/compiled/IAutoMovieStagedEvent";

/**
 * One play of a staged event on the output clock of a sequence.
 *
 * There is one per play of an event inside an entry's trimmed range, so an event
 * whose shot two entries play appears twice, told apart by `entry`.
 */
export interface IAutoMoviePlaybackEvent {
  /** Id of the event within its shot, the same in every play. */
  id: string;

  /** What happened. */
  kind: IAutoMovieStagedEvent["kind"];

  /**
   * Ids of the bodies that take part, in the order of the staged event. Empty
   * when the staging of the shot cannot be read.
   */
  bodies: readonly string[];

  /** Where it happened in the world, metres. `null` when it has no place. */
  point: IAutoMovieVector3 | null;

  /**
   * Unit normal of the touch in the world, from the first body to the second.
   * `null` when nothing touches.
   */
  normal: IAutoMovieVector3 | null;

  /** Momentum given to the second body, newton seconds. `null` without impact. */
  impulse: IAutoMovieVector3 | null;

  /** Speed before it, metres per second along the normal. `null` without impact. */
  speed: number | null;

  /** Index of the playing entry in `sequence.shots`. */
  entry: number;

  /** Id of the shot that owns the event. */
  shot: string;

  /** Shot-local second of the event. */
  shotTime: number;

  /**
   * Output second at which this play shows the event, after trims, rate changes
   * and transitions.
   */
  globalTime: number;
}
