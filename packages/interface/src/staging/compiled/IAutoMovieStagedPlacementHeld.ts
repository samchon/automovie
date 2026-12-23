import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/** The root follows a link of another body. */
export interface IAutoMovieStagedPlacementHeld {
  /** The variant. */
  readonly type: "held";

  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Number of the relation that holds it. */
  readonly relation: number;

  /** Number of the holding body. */
  readonly body: number;

  /** Number of the holding link in that body's rig. */
  readonly link: number;

  /** Number of the curve of the root's place in the holding link. */
  readonly place: number;

  /** Number of the curve of the root's attitude in the holding link. */
  readonly attitude: number;
}
