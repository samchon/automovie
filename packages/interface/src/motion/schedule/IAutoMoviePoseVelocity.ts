import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** A pose's velocity. */
export interface IAutoMoviePoseVelocity {
  /** Flexion, abduction and twist rates per bone, degrees per second. */
  joints: ([number, number, number] | undefined)[];

  /**
   * Each joint's angular velocity, radians per second, in the frame its
   * articulation is applied in (after the bone's rest rotation).
   */
  spins: (IAutoMovieVector3 | undefined)[];

  /** Root translation rate, metres per second, the pose's parent frame. */
  linear: IAutoMovieVector3;

  /** Root angular velocity, radians per second, the pose's parent frame. */
  angular: IAutoMovieVector3;
}
