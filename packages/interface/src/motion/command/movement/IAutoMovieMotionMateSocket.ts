import type { IAutoMovieMotionHumanSheath } from "../../human/templates/interaction/IAutoMovieMotionHumanSheath";

/**
 * A blade seated in its carrier along the mouth's +Y. The line it is drawn
 * along ends where the tip clears the mouth.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionMateSocket extends IAutoMovieMotionHumanSheath.IParams {
  /** A seat in another prop. */
  readonly type: "socket";

  /** The worn or placed carrier. */
  readonly carrier: string;

  /** The free blade. */
  readonly blade: string;
}
