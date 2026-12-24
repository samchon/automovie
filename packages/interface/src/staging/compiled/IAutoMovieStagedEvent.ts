import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";

/** What happened at one moment. */
export interface IAutoMovieStagedEvent {
  /** Second. */
  readonly second: number;

  /** The statement that caused it, with its pass. */
  readonly statement: IAutoMovieStagingAddress;

  /**
   * What happened.
   *
   * - `begin` and `end`: a statement with an interval starts or stops.
   * - `impact`: two bodies meet with a speed.
   * - `instant`: a declared instant is reached.
   * - `change`: a body is replaced, or a coordinate is locked or released.
   */
  readonly kind: "begin" | "end" | "impact" | "instant" | "change";

  /** Numbers of the bodies that take part. */
  readonly bodies: Int32Array;

  /**
   * Number of the relation that begins, ends or takes the impact, or -1 when the
   * event has none.
   */
  readonly relation: number;

  /**
   * Unit normal of the touch in the world, from the first body to the second.
   * `null` when nothing touches.
   */
  readonly normal: IAutoMovieVector3 | null;

  /** Where it happened in the world, metres. `null` when it has no place. */
  readonly point: IAutoMovieVector3 | null;

  /** Momentum given to the second body, newton seconds. `null` without impact. */
  readonly impulse: IAutoMovieVector3 | null;

  /** Speed before it, metres per second along the normal. `null` without impact. */
  readonly speed: number | null;
}
