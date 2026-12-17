import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ArcheryFlightTarget } from "./ArcheryFlightTarget";

/** Inputs for a closed-form ballistic arrow flight with tangent orientation and impact sticking. */
export interface IArcheryFlightTrajectoryInput {
  /** Arrow root (nock) position at release, world metres. */
  readonly origin: IAutoMovieVector3;

  /** Arrow launch velocity at release, world metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** Release instant on the film clock, seconds. */
  readonly start: number;

  /**
   * Positive maximum flight duration after release, seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;

  /**
   * Arrow length from nock origin to striking point along local `+Y`, metres.
   * Zero treats the root as the striking point; defaults to 0.
   */
  readonly length?: number;

  /**
   * Embedding depth along the impact velocity vector, metres, in `[0, length]`.
   * Defaults to `min(ARROW_DEFAULT_EMBED, length)` (2 in, Pope 1923).
   */
  readonly embed?: number;

  /** Optional release rotation whose local `+X` sets the flight's constant roll angle. */
  readonly roll?: IAutoMovieQuaternion;

  /** Constant gravity acceleration, world m/s²; `AutoMovieCoreGravity.down()` when absent. */
  readonly gravity?: IAutoMovieVector3;

  /** Optional level ground height in world metres; arrows hitting it stick as `"ground"`. */
  readonly floor?: number;

  /** Fixed targets checked for earliest impact over `(0, duration]`. */
  readonly targets?: readonly ArcheryFlightTarget[];
}
