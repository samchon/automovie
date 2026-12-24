/**
 * A slide that takes up the body's leg so its tip stays on the support.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelPlanted {
  /** The planted tip. */
  readonly type: "planted";

  /** The free prismatic tip, travelling along +Y of the unturned root. */
  readonly link: string;
}
