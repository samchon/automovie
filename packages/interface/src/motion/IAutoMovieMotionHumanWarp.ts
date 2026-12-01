import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetLink } from "./IAutoMovieMotionFrameTargetLink";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionWarp } from "./IAutoMovieMotionWarp";

/**
 * Contracts of motion warping (`AutoMovieMotionHumanWarp`): an authored path
 * aligned to a target that may move over a window, after Witkin and Popović
 * 1995 and Unreal's Motion Warping.
 */
export namespace IAutoMovieMotionHumanWarp {
  /** How the displacement reaches the path (`IAutoMovieMotionWarp.Mode`). */
  export type Mode = IAutoMovieMotionWarp.Mode;

  /** How much of each axis is warped (`IAutoMovieMotionWarp.IMask`). */
  export type IMask = IAutoMovieMotionWarp.IMask;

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

    /** Which bone of the motion lands on the target; the root when absent. */
    point?: IAutoMovieMotionFrameTargetLink;

    /** The instant the warp opens. */
    from: Instant;

    /** The instant the motion lands on the target. */
    at: Instant;

    /** How the displacement is applied; `displace` when absent. */
    mode?: Mode;

    /** The axes warped; every axis when absent. */
    mask?: IMask;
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
    from: Instant;

    /** The instant the path meets the target. */
    at: Instant;

    /** The frame the displacement is added in; `world` when absent. */
    frame?: "world" | "root" | "shoulder";

    /** How the displacement is applied; `displace` when absent. */
    mode?: Mode;

    /** The axes warped; every axis when absent. */
    mask?: IMask;
  }
}
