import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * The chest wall pressed in, as a compressed chest yields while the spine stays
 * still. It moves no joint.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedCompression
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "compression";

  /**
   * The live input that presses. The wall then yields by how far that input's
   * origin has passed `point` inward, at most `depth`. The yield is `depth`
   * itself when absent.
   */
  input?: string;

  /** The bone that carries the pressed site. */
  bone: AutoMovieHumanoidBone;

  /** The pressed site in that bone's frame, metres. */
  point: IAutoMovieVector3;

  /** The inward direction there in that bone's frame, unit length. */
  inward: IAutoMovieVector3;

  /** The yield, or the greatest one under an input, metres, width 1. */
  depth: IAutoMovieMotionHumanPreparedCurve;
}
