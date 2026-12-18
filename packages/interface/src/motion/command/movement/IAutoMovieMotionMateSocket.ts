import type { IAutoMovieMotionHumanProp } from "../../human/templates/interaction/IAutoMovieMotionHumanProp";
import type { IAutoMovieMotionHumanSheath } from "../../human/templates/interaction/IAutoMovieMotionHumanSheath";

/**
 * A blade seated in its carrier along the mouth's +Y. The line it is drawn
 * along ends where the tip clears the mouth.
 */
export interface IAutoMovieMotionMateSocket extends IAutoMovieMotionHumanSheath.IParams {
  /** A seat in another prop. */
  readonly type: "socket";

  /** The worn or placed carrier. */
  readonly carrier: IAutoMovieMotionHumanProp;

  /** The free blade. */
  readonly blade: IAutoMovieMotionHumanProp;
}
