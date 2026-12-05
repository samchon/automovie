import type { IAutoMovieJointPose } from "@automovie/interface";

/*
 * The arm's joints as Tolani, Goswami and Badler 2000 (Graphical Models 62:353,
 * section 3.3) read them for a free hand attitude: the shoulder's three angles,
 * the hinge, and the wrist's three as one spherical joint whose distal twist
 * the rig takes in the forearm; their ranges, the terms of F, and their check
 * by the rig's own clamp (`AutoMovieEngineKinematics.clampJointToSkeleton`), in the fit's frame (a left
 * arm is solved as its mirror image's right) and named on the arm's own side.
 */

/**
 * The free angles of one family: the root, the hinge and the wrist.
 */
export interface IHumanArmReachJointsFreeAngles {
  /**
   * The root joint.
   */
  upper: IAutoMovieJointPose;

  /**
   * The mid joint, its hinge only.
   */
  lower: IAutoMovieJointPose;

  /**
   * The end joint, its twist the distal twist the forearm takes.
   */
  effector: IAutoMovieJointPose;
}
