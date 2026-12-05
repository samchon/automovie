import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A segment's bounding capsule (`prepare`).
 */
export interface IWalkLegCapsulesCapsule {
  /**
   * Whether its axis lies on its bone's line, a thigh's or a shank's, which
   * carries it as the leg bends; otherwise it is carried rigidly with the
   * foot.
   */
  line: boolean;

  /**
   * On a bone's line, where its axis begins, metres along the line from the
   * joint toward the child joint.
   */
  lo: number;

  /**
   * On a bone's line, where its axis ends.
   */
  hi: number;

  /**
   * Carried with the foot, one end of its axis, metres from the bone's joint
   * in the rest frame.
   */
  from: IAutoMovieVector3;

  /**
   * Carried with the foot, the other end.
   */
  to: IAutoMovieVector3;

  /**
   * Its radius, metres.
   */
  radius: number;
}
