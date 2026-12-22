import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One declared bearing of a foot, its instants in seconds of the action. */
export interface IFootWindow {
  side: AutoMovieHumanSide;

  /** The second it lands; `0` for a foot borne on entry. */
  start: number;

  /** The second it leaves; the action's end for a foot that stays. */
  end: number;

  /** The point that bears, from the sole's middle in the sole's frame. */
  socket: IAutoMovieVector3;

  /**
   * The target's frame, where the socket lands: +Y out of the surface, +Z along
   * the foot. A foot that bears already stays when absent, and the pose decides
   * where a foot in the air lands.
   */
  target?: IAutoMovieRigidTransform;

  /** Degrees the foot stands turned about the target's +Y. None when absent. */
  heading?: number;

  /** Degrees the foot turns about its socket over the window. None when absent. */
  pivot?: number;
}
