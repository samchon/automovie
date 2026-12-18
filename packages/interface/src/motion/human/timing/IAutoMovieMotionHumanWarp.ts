import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetLink } from "../../frame/IAutoMovieMotionFrameTargetLink";
import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionWarp } from "../../trajectory/IAutoMovieMotionWarp";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * Contracts of motion warping (`AutoMovieMotionHumanWarp`): an authored path
 * aligned to a target that may move over a window, after Witkin and Popović
 * 1995 and Unreal's Motion Warping.
 */
export namespace IAutoMovieMotionHumanWarp {
  /**
   * The root aligned to a target by an instant.
   *
   * @template Instant The instants the phases name.
   */
  export interface IRoot<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** Where the motion must land, read live. */
    target: IAutoMovieMotionFrameTarget;

    /**
     * Which bone or body site of the motion lands on the target; the root when
     * absent.
     */
    point?: IAutoMovieMotionFrameTargetLink | IAutoMovieMotionFrameTargetSite;

    /** The instant the warp opens. */
    start: Instant;

    /** The instant the motion lands on the target. */
    time: Instant;

    /** How the displacement is applied; `displace` when absent. */
    mode?: IAutoMovieMotionWarp.Mode;

    /** The axes warped; every axis when absent. */
    mask?: IAutoMovieMotionWarp.IMask;
  }

  /**
   * An effector's authored path aligned to a target over a window.
   *
   * @template Instant The instants the phases name.
   */
  export interface IEffector<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The effector whose path is warped. */
    effector: IAutoMovieMotionHumanEffector;

    /** Where its path must end, read live. */
    target: IAutoMovieMotionFrameTarget;

    /** The instant the warp opens. */
    start: Instant;

    /** The instant the path meets the target. */
    time: Instant;

    /** The frame the displacement is added in; `world` when absent. */
    frame?: "world" | "root" | "shoulder";

    /** How the displacement is applied; `displace` when absent. */
    mode?: IAutoMovieMotionWarp.Mode;

    /** The axes warped; every axis when absent. */
    mask?: IAutoMovieMotionWarp.IMask;
  }
}
