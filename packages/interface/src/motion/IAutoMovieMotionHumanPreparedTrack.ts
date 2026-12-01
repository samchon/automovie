import type { IAutoMovieMotionHumanPreparedAim } from "./IAutoMovieMotionHumanPreparedAim";
import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";
import type { IAutoMovieMotionHumanPreparedJoint } from "./IAutoMovieMotionHumanPreparedJoint";
import type { IAutoMovieMotionHumanPreparedLimb } from "./IAutoMovieMotionHumanPreparedLimb";
import type { IAutoMovieMotionHumanPreparedProp } from "./IAutoMovieMotionHumanPreparedProp";
import type { IAutoMovieMotionHumanPreparedRoot } from "./IAutoMovieMotionHumanPreparedRoot";

/** One prepared track of a motion, evaluated in list order. */
export type IAutoMovieMotionHumanPreparedTrack =
  | IAutoMovieMotionHumanPreparedRoot
  | IAutoMovieMotionHumanPreparedJoint
  | IAutoMovieMotionHumanPreparedLimb
  | IAutoMovieMotionHumanPreparedAim
  | IAutoMovieMotionHumanPreparedProp;

/** What every prepared track holds. */
export namespace IAutoMovieMotionHumanPreparedTrack {
  /** A track's window and weight. */
  export interface IBase {
    /** The action second it starts to write. */
    from: number;

    /** The action second it stops. */
    to: number;

    /** Its weight over the motion beneath, width 1; 1 when absent. */
    weight?: IAutoMovieMotionHumanPreparedCurve;

    /**
     * A second weight, multiplied with the first: how the performance lays a
     * whole action or layer over another, width 1; 1 when absent.
     */
    mask?: IAutoMovieMotionHumanPreparedCurve;

    /**
     * A second weight, multiplied with the first: how the performance lays the
     * whole action over another, width 1; 1 when absent.
     */
    mask?: IAutoMovieMotionHumanPreparedCurve;
  }
}
