import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanAidWalkHeld } from "./IAutoMovieMotionHumanAidWalkHeld";
import type { IAutoMovieMotionHumanAidWalkWalker } from "./IAutoMovieMotionHumanAidWalkWalker";

/**
 * A held prop's support order and a sequence of authored floor stations.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanAidWalk =
  | IAutoMovieMotionHumanAidWalkHeld
  | IAutoMovieMotionHumanAidWalkWalker;

/** The aid alternatives and floor stations of the aided walk. */
export namespace IAutoMovieMotionHumanAidWalk {
  /** A single-grip aid's kind. */
  export type HeldKind = "cane" | "crutch";

  /** What every aided walk names: the prop and the floor stations. */
  export interface ICommon {
    /**
     * The prop, standing on the floor within the hand's reach. A cane or crutch
     * declares the sites `grip` and `tip`. A walker declares `leftGrip`,
     * `rightGrip` and one `tip` on the floor.
     */
    prop: string;

    /**
     * Consecutive floor stations of the body, from the held standing pose.
     *
     * @minItems 1
     */
    stations: readonly IStation[];

    /**
     * The world floor point about which every station's `turn` carries the feet
     * and the aid as one rigid whole, metres. The performer's entered root when
     * absent.
     */
    origin?: IAutoMovieVector3;
  }

  /** A floor endpoint, the film time to reach it and an optional grounded hold. */
  export interface IStation {
    /** World X displacement from the entry station, in metres. */
    x: number;

    /** World Z displacement from the entry station, in metres. */
    z: number;

    /**
     * Heading change relative to the action entry, in degrees. Defaults to
     * zero.
     */
    turn?: number;

    /**
     * Positive film seconds to advance the aid and both feet once.
     *
     * @exclusiveMinimum 0
     */
    duration: number;

    /** An aid-first step with an authored period of supported travel. */
    brace?: IBrace;

    /**
     * Nonnegative film seconds after both feet reach this station. The
     * aid and both feet stay planted and the chosen hands keep their grips. A
     * positive hold emits `aidPauseN` and `aidResumeN`, where `N` is the
     * station number starting at one. The default is zero.
     *
     * @minimum 0
     */
    pause?: number;
  }

  /**
   * The timing and support share of one braced station. The three spans together
   * are shorter than the station's `duration`.
   */
  export interface IBrace {
    /**
     * Positive seconds of aid travel while both feet stay planted.
     *
     * @exclusiveMinimum 0
     */
    advance: number;

    /**
     * Positive seconds from planting the aid to loading it and taking the first step.
     *
     * @exclusiveMinimum 0
     */
    settle: number;

    /**
     * Positive seconds of the first step, taken by the foot across from the
     * holding hand, and on a walker by the foot ahead as the walk is entered.
     * The second step takes the rest of the station.
     *
     * @exclusiveMinimum 0
     */
    lead: number;

    /**
     * Total aid load during the two steps, as a share of body weight strictly between 0 and 1.
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    load: number;
  }
}
