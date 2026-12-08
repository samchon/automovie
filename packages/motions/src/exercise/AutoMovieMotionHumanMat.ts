import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { matStances } from "../internal/exercise-floor/matStances";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanTerrain } from "../terrain/AutoMovieMotionHumanTerrain";

/**
 * Floor exercises on a mat, each a row of the supported-stance planner
 * ({@link AutoMovieMotionHumanTerrain.support}).
 */
export namespace AutoMovieMotionHumanMat {
  /** A set of push-ups. */
  export interface IPushUp {
    /** Positive whole repetitions. */
    count: number;

    /**
     * Stay in the straight-arm front support at the end, for a plank or
     * another set to follow; step in and stand when absent.
     */
    stay?: boolean;
  }

  /** A held straight-arm plank. */
  export interface IPlank {
    /** Seconds held still, greater than zero. */
    hold: number;

    /** Stay in the front support at the end; step in and stand when absent. */
    stay?: boolean;
  }

  /**
   * Do a set of push-ups on the floor.
   *
   * From standing the body crouches with the palms on the floor ahead
   * (`palms`), steps the left then the right foot back into the straight-arm
   * front support (`stepBack`, `plank`). Entered with both palms bearing, as
   * after a plank that stayed down, it starts in the support. Each repetition
   * lowers the chest to `bottom<i>` and presses back to `top<i>`, one-based,
   * a provisional second each. Unless `stay` is set the feet step in
   * (`stepIn`, `crouched`) and the body stands at `stood`, the palms let go.
   * The head and nothing else stays free for overlays.
   *
   * @param context The standing or front-supported entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `count` when it is
   *   not a positive whole number, and as {@link AutoMovieMotionHumanTerrain.support}
   *   when a stance cannot be reached.
   * @mechanics delegated
   */
  export function pushUp(
    context: IAutoMovieMotionHumanActionContext<IPushUp>,
  ): IAutoMovieMotionHumanPrepared {
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      context.params.count,
    );
    return planned(context, context.params.stay, matStances.pushUps(count));
  }

  /**
   * Hold a straight-arm plank on the floor.
   *
   * The body goes down from standing as {@link pushUp} does, or starts in
   * the support when both palms bear at entry, then holds the front support
   * still until `held`. Unless `stay` is set it steps in and stands at
   * `stood`, as {@link pushUp} does.
   *
   * @param context The standing or front-supported entry and the hold.
   * @returns The prepared plank on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `hold` when it is not
   *   above zero, and as {@link AutoMovieMotionHumanTerrain.support} when a
   *   stance cannot be reached.
   * @mechanics delegated
   */
  export function plank(
    context: IAutoMovieMotionHumanActionContext<IPlank>,
  ): IAutoMovieMotionHumanPrepared {
    const hold: number = AutoMovieMotionHumanRefusal.Bound.above(
      "hold",
      context.params.hold,
      0,
      "s",
    );
    return planned(context, context.params.stay, matStances.hold(hold));
  }

  /** Wrap the exercise's stances in the descent and rise its entry needs. */
  function planned<Params>(
    context: IAutoMovieMotionHumanActionContext<Params>,
    stay: boolean | undefined,
    work: readonly IAutoMovieMotionHumanSupport.IStance[],
  ): IAutoMovieMotionHumanPrepared {
    const stances: IAutoMovieMotionHumanSupport.IStance[] = [
      ...(matStances.supported(context.entry) ? [] : matStances.descend()),
      ...work,
      ...(stay === true ? [] : matStances.rise()),
    ];
    return AutoMovieMotionHumanTerrain.support({ ...context, params: { stances } });
  }
}
