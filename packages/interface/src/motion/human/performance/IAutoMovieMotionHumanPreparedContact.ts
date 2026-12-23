import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionHumanContactWindow } from "../contact/IAutoMovieMotionHumanContactWindow";

/**
 * A contact window of a prepared motion, as data: a span over which a body part
 * bears on something. Its shares are of the motion's duration, `from <= to`,
 * both in [0, 1].
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedContact {
  /** The body part in contact. */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /** How it bears. */
  kind: IAutoMovieMotionHumanContactWindow["kind"];

  /** Start share. */
  start: number;

  /** End share. */
  end: number;

  /** The frame the contact bears on. */
  support: IAutoMovieMotionHumanContactWindow.ISupport;

  /** The prop's displacement in the grip frame over the contact window. */
  inHand?: IAutoMovieMotionHumanContactWindow["inHand"];

  /** The surface region that touches; the part's own place when absent. */
  region?: AutoMovieHumanoidRegion;

  /** Geometric evidence for a dry bearing contact; none when absent. */
  material?: IAutoMovieMotionHumanContactWindow.IMaterial;

  /** The point of a planted foot that holds its place. */
  socket?: IAutoMovieMotionHumanContactWindow.Socket;

  /**
   * The share of the body's weight this contact bears, in [0, 1].
   * Omission follows the rules of {@link IAutoMovieMotionHumanContactWindow.load}.
   * A grip carries weight only when its prepared window states a load.
   * Preserve that share when clipping or continuing the grip.
   *
   * @minimum 0
   * @maximum 1
   */
  load?: number;
}
