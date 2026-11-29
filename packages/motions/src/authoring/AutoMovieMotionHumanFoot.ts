import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Places a foot: planted on a surface bearing on a point, rocked about its
 * ball or heel (the forefoot rocker, Perry), or turned about the vertical
 * through its ball or heel. Each is a `contact`-stage modifier, so the foot is
 * re-asserted after every other stage.
 */
export namespace AutoMovieMotionHumanFoot {
  /**
   * A foot planted on a surface frame over a window, bearing on the given
   * point, the sole aligned to the surface's normal within the ankle's range.
   * The part opens a support contact window.
   *
   * Refuses with `reach` (axis `target`) when the leg cannot reach the surface.
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the surface, the bearing point and the window.
   * @returns The part.
   */
  export function plant<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPlant<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanFoot.plant", "M2", [context, props]);
  }

  /**
   * A heel lifted about the metatarsophalangeal axis with the ball fixed, or a
   * toe lifted about the heel, by an angle.
   *
   * Refuses with `parameter` (axis `angle`) beyond the ankle's range.
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the fixed point, the angle and the window.
   * @returns The part.
   */
  export function rock<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IRock<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanFoot.rock", "M2", [context, props]);
  }

  /**
   * A planted foot turned about the vertical through its ball or heel (a
   * punch's pivot, a round kick's support foot, a turn on the spot), mirrored
   * by side.
   *
   * Refuses with `parameter` (axis `yaw`) beyond the hip's rotation range.
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the point, the yaw and the window.
   * @returns The part.
   */
  export function pivot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPivot<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanFoot.pivot", "M2", [context, props]);
  }
}
