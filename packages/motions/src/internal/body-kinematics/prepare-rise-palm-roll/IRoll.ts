import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";
import type { AutoMovieEngineQuaternion } from "@automovie/engine";

/**
 * A loaded palm's fixed tangent turn and actual hand-local contact frame.
 */
export interface IRoll {
  /**
   * The arm that needs forearm clearance.
   */
  limb: `${AutoMovieHumanSide}Arm`;
  /**
   * The tangent-plane rotation from fingers toward the projected forearm,
   * degrees.
   */
  angle: number;
  /**
   * The material frame that stays on its site when the wrist turns.
   */
  palm: IAutoMovieMotionHumanHand.IFrame;
  /**
   * The turn about the palm's normal by an angle, degrees.
   */
  turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle>;
}
