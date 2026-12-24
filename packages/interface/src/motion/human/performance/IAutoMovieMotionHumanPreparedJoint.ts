import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * A joint's clinical angles, written or added.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedJoint
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "joint";

  /** The joint. */
  bone: AutoMovieHumanoidBone;

  /** Flexion, abduction and twist, degrees, width 3. */
  angles: IAutoMovieMotionHumanPreparedCurve;

  /** Whether they replace the angles beneath or add to them. */
  blend: "replace" | "add";

  /** Whether the track supplies the entered pose beneath the action's parts. */
  entered?: true;

  /** False for incidental motion such as arm swing that yields to a hold. */
  driven?: false;

  /** Whether it is a transition's decaying offset; false when absent. */
  transition?: boolean;
}
