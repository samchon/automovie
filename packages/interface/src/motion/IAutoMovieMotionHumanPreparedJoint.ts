import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanPreparedTrack } from "./IAutoMovieMotionHumanPreparedTrack";
import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";

/** A joint's clinical angles, written or added. */
export interface IAutoMovieMotionHumanPreparedJoint
  extends IAutoMovieMotionHumanPreparedTrack.IBase {
  /** The variant's tag. */
  type: "joint";

  /** The joint. */
  bone: AutoMovieHumanoidBone;

  /** Flexion, abduction and twist, degrees, width 3. */
  angles: IAutoMovieMotionHumanPreparedCurve;

  /** Whether they replace the angles beneath or add to them. */
  blend: "replace" | "add";
}
