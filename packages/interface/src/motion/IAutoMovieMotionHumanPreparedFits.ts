import type { IAutoMovieJointPose } from "../pose/IAutoMovieJointPose";
import type { IAutoMovieMotionHumanResolveHumanPosture } from "./IAutoMovieMotionHumanResolveHumanPosture";

/**
 * What a posture's limb goals are closed from, solved once on the placed,
 * composed act: the performance prepares it after every action is placed.
 */
export interface IAutoMovieMotionHumanPreparedFits {
  /**
   * The swivel and branch each limb's goal is closed from at an action second:
   * an evaluation of prepared knots.
   */
  near: (seconds: number) => IAutoMovieMotionHumanResolveHumanPosture.INear;

  /** The legs' fit while they and the body under them hold still. */
  legs?: IAutoMovieMotionHumanPreparedFits.ILegs;
}

/** Companion contracts of {@link IAutoMovieMotionHumanPreparedFits}. */
export namespace IAutoMovieMotionHumanPreparedFits {
  /** The legs' fit over a window in which nothing a leg's fit reads moves. */
  export interface ILegs {
    /** The window's first action second. */
    from: number;

    /** The window's last action second. */
    to: number;

    /** The legs' joints in the skeleton's bone order, none for another bone. */
    joints: readonly (IAutoMovieJointPose | undefined)[];

    /** The legs' seeds. */
    seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
  }
}
