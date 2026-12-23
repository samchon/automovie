import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetProportional } from "../../frame/IAutoMovieMotionFrameTargetProportional";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";

/**
 * An effector carried along one continuous path, turning as it goes, such as a
 * staff swung through a figure of eight.
 *
 * It moves through the path without stopping. Use a goal stage for a place
 * that is reached and held.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanReachCourseStage<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The variant's tag. */
  type: "course";

  /** What is carried. */
  effector: IAutoMovieMotionHumanEffector;

  /** The frame whose origin the path is stated from. */
  of: IAutoMovieMotionFrameTarget;

  /** The axes of the path, as for a proportional place; `of` when absent. */
  axes?: IAutoMovieMotionFrameTargetProportional["axes"];

  /** The length of one unit of the path, in body measures or metres. */
  unit: Pick<IAutoMovieMotionFrameTargetProportional.IDistance, "shares" | "metres">;

  /** The place along the path, in units. */
  place: IAutoMovieMotionHumanReachCourseStage.IVector;

  /** Where the carried frame's +Z points along the path, without unit length. */
  forward: IAutoMovieMotionHumanReachCourseStage.IVector;

  /** Where its +Y points, as far as `forward` allows. */
  up: IAutoMovieMotionHumanReachCourseStage.IVector;

  /**
   * Take `place`, `forward` and `up` with every +X component negated, so that a
   * path authored for the left side is done on the right. As authored when
   * absent.
   */
  mirrored?: boolean;

  /** The instant the path is joined. */
  start: Instant;

  /** The instant it ends, at an even pace along it. */
  end: Instant;
}

export namespace IAutoMovieMotionHumanReachCourseStage {
  /** Three components that change along the path. */
  export interface IVector {
    /** Along +X. */
    x: IComponent;

    /** Along +Y. */
    y: IComponent;

    /** Along +Z. */
    z: IComponent;
  }

  /** A constant, or a value that runs straight and swings along the path. */
  export type IComponent = number | ICurve;

  /**
   * At the share `u` of the path, `from + (to - from) u` plus each wave's
   * `amplitude sin(360 turns u + phase)`.
   */
  export interface ICurve {
    /** The straight part's value as the path starts. */
    from: number;

    /** The straight part's value as it ends; `from` when absent. */
    to?: number;

    /** The swings added to it; none when absent. */
    waves?: readonly IWave[];
  }

  /** One sinusoidal swing. */
  export interface IWave {
    /** The greatest displacement. */
    amplitude: number;

    /** The cycles over the whole path. */
    turns: number;

    /** The angle at the path's start, degrees; 0 when absent. */
    phase?: number;
  }
}
