import type { IAutoMovieJointPose } from "../../../pose/IAutoMovieJointPose";
import type { IAutoMovieMotionHumanResolveHumanPosture } from "../templates/interaction/IAutoMovieMotionHumanResolveHumanPosture";

/**
 * What a posture's limb and digit goals close from, solved once on the placed,
 * composed act. The performance prepares the nearby fit seeds and keeps the
 * admitted legs of a still window.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedFits {
  /** The nearby fit seeds at action second `t`. */
  near(t: number): IAutoMovieMotionHumanResolveHumanPosture.INear;

  /** The legs' admitted fit over their still window, when prepared. */
  legs?: IAutoMovieMotionHumanPreparedFits.ILegs;
}

/** Companion contracts of {@link IAutoMovieMotionHumanPreparedFits}. */
export namespace IAutoMovieMotionHumanPreparedFits {
  /** The leg fit kept over a still window. */
  export interface ILegs {
    /** The window's first action second, included. */
    start: number;

    /** The window's last action second, excluded. */
    end: number;

    /** The admitted leg joints in body joint order. */
    joints: readonly (IAutoMovieJointPose | undefined)[];

    /** The chosen seeds for both legs, including a fit without a seed. */
    seeds: Required<
      Pick<
        IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
        "leftLeg" | "rightLeg"
      >
    >;
  }
}
