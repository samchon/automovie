import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Counter-gravity demands computed from actual mass centres and attachment
 * poses.
 */
export namespace IAutoMoviePhysicalGravityTorques {
  /**
   * Counter actual downstream gravitational moments through the same bounded
   * joint motors. Joints arrive in postorder, so one mass/first-moment
   * accumulation includes every attachment in linear work. This is feed-forward
   * actuator demand, not an additional unbounded force or a change to any
   * physical mass or gravity.
   */
  export interface IResult {
    /**
     * Counter-gravity demands in the profile's joint order, N m, each in its
     * parent's joint frame. Downstream mass is included; motor caps apply
     * later.
     */
    joints: IAutoMovieVector3[];
    /**
     * Counter-gravity demand about the root body's actual COM, in world-axis N
     * m.
     */
    root: IAutoMovieVector3;
  }
}
