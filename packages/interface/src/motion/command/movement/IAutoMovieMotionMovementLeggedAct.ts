import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedAlternating } from "./IAutoMovieMotionLeggedAlternating";
import type { IAutoMovieMotionLeggedKeyed } from "./IAutoMovieMotionLeggedKeyed";
import type { IAutoMovieMotionLeggedSteps } from "./IAutoMovieMotionLeggedSteps";
import type { IAutoMovieMotionMovementLeggedPose } from "./IAutoMovieMotionMovementLeggedPose";

/**
 * A stand-to-stand movement on a local entry, hold and exit clock.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementLeggedAct
  extends IAutoMovieMotionMovementLeggedAct.ISubject {
  readonly type: "leggedAct";
  /**
   * Entry duration in seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly entry: number;
  /**
   * Hold duration in seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly hold: number;
  /**
   * Exit duration in seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly exit: number;
  readonly program: IAutoMovieMotionMovementLeggedAct.IProgram;
}

export namespace IAutoMovieMotionMovementLeggedAct {
  /** Same rig and ground as absolute poses, with timing supplied by the occurrence. */
  export interface ISubject extends Omit<
    IAutoMovieMotionMovementLeggedPose,
    "type" | "keys" | "shakes"
  > {
    /** First film second before any recurring placement. */
    readonly start: number;
  }

  /** The compiler places each posture, support transfer and oscillation. */
  export type IProgram =
    | IAutoMovieMotionLeggedKeyed
    | IAutoMovieMotionLeggedAlternating
    | IAutoMovieMotionLeggedSteps;

  /** A posture before assignment to a film instant. */
  export type IPose = Omit<IAutoMovieMotionLegged.IPoseKey, "time">;

  /** A posture within one interval of the local clock. */
  export interface IKey extends IPose {
    /**
     * Elapsed fraction, inclusive of both boundaries.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share: number;
  }
}
