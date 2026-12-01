import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * A chain turned toward a live input, in one closed-form pass over its bones:
 * a gaze or an aimed limb.
 */
export interface IAutoMovieMotionHumanPreparedAim
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "aim";

  /** The live input aimed at. */
  input: string;

  /** The chain from its root to the bone aimed. */
  bones: readonly AutoMovieHumanoidBone[];

  /** Each bone's share of the turn, in [0, 1], the last being 1. */
  weights: readonly number[];

  /** The aimed axis in the last bone's own frame, unit length. */
  axis: IAutoMovieVector3;

  /**
   * The point the axis leaves from, in the last bone's own frame, metres: a
   * held prop's site. The bone's own origin when absent.
   */
  point?: IAutoMovieVector3;
}
