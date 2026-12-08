import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import type { IMatRow } from "../internal/exercise-floor/IMatRow";
import { MAT_ROWS } from "../internal/exercise-floor/MAT_ROWS";
import type { MatFamily } from "../internal/exercise-floor/MatFamily";
import { matStances } from "../internal/exercise-floor/matStances";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanTerrain } from "../terrain/AutoMovieMotionHumanTerrain";

/**
 * Floor exercises on a mat, each a row of the supported-stance planner
 * ({@link AutoMovieMotionHumanTerrain.support}).
 *
 * Every exercise rests in one support: the straight-arm front support on
 * palms and toes, lying on the back with the knees bent, the leaning seat, or
 * hands and knees. From standing the body crouches with the palms on the
 * floor ahead (`palms`) or behind, then steps the feet back into the front
 * support (`stepBack`, `plank`), sits (`seated`) and lies back (`lying`) or
 * leans with the hands free (`sat`), or kneels (`kneeled`). Entered resting
 * in the exercise's own support, as after a set that stayed down, it starts
 * there; entered lying or sitting for the other, it props on the hands
 * (`propped`) and lies or sits. Unless `stay` is set it comes up to the
 * crouch (`crouched`) and stands at `stood`, the palms let go. Moves take a
 * provisional second.
 */
export namespace AutoMovieMotionHumanMat {
  /** A set of repetitions. */
  export interface ISet {
    /** Positive whole repetitions. */
    count: number;

    /** Seconds each repetition's top is held still, at least zero; none when absent. */
    hold?: number;

    /** Stay in the exercise's support at the end; come up and stand when absent. */
    stay?: boolean;
  }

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
   * In the front support each repetition lowers the chest to `bottom<i>` and
   * presses back to `top<i>`, one-based, a provisional second each.
   *
   * Scenarios:
   * 1. A member drops from standing, does two push-ups and stands.
   * 2. A set that stays down hands over to a plank.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `count` when it is
   *   not a positive whole number, and as {@link AutoMovieMotionHumanTerrain.support}
   *   when a stance cannot be reached.
   * @mechanics delegated
   */
  export function pushUp(
    context: IAutoMovieMotionHumanActionContext<IPushUp>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.pushUp, {
      count: context.params.count,
      stay: context.params.stay,
    });
  }

  /**
   * Hold a straight-arm plank on the floor.
   *
   * The body goes into the front support, then holds it still until `held`.
   *
   * Scenarios:
   * 1. A member holds a three-second plank after bird dogs.
   *
   * @param context The standing or floor entry and the hold.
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
    return planned(
      context,
      "front",
      context.params.stay,
      matStances.still("front", hold),
    );
  }

  /**
   * Do mountain climbers in the front support.
   *
   * Each repetition drives the left knee toward the chest at `left<i>`, back
   * at `leftBack<i>`, then the right at `right<i>` and `rightBack<i>`, 0.4 s
   * each.
   *
   * Scenarios:
   * 1. After a glute bridge that stayed down, six climbers and a stand.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link pushUp}, and `parameter`
   *   on a negative `hold`.
   * @mechanics delegated
   */
  export function mountainClimber(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.mountainClimber, context.params);
  }

  /**
   * Do crunches lying on the back, knees bent.
   *
   * Each repetition curls the shoulders off the floor at `curl<i>` and lays
   * them back at `lower<i>`.
   *
   * Scenarios:
   * 1. Two crunches that stay down for bicycle crunches.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link mountainClimber}.
   * @mechanics delegated
   */
  export function crunch(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.crunch, context.params);
  }

  /**
   * Do sit-ups lying on the back, knees bent.
   *
   * Each repetition brings the trunk up toward the knees at `up<i>` and lays
   * it back at `down<i>`, 1.2 s each.
   *
   * Scenarios:
   * 1. Two sit-ups before a lying leg raise.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link mountainClimber}.
   * @mechanics delegated
   */
  export function sitUp(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.sitUp, context.params);
  }

  /**
   * Do bicycle crunches lying on the back.
   *
   * The shoulders curl and the feet leave the floor; each repetition turns
   * the trunk toward the left knee drawn in at `left<i>` and the right at
   * `right<i>`, and the body lies back with the soles down at `rested`.
   *
   * Scenarios:
   * 1. Four bicycle crunches after crunches that stayed down.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link mountainClimber}.
   * @mechanics delegated
   */
  export function bicycleCrunch(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.bicycleCrunch, context.params);
  }

  /**
   * Raise the straight legs lying on the back.
   *
   * Each repetition raises the legs square to the floor at `raise<i>` and
   * lowers them straight at `lower<i>`, 1.2 s each; the knees bend back to
   * the soles at `rested`.
   *
   * Scenarios:
   * 1. One leg raise after sit-ups.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link mountainClimber}.
   * @mechanics delegated
   */
  export function lyingLegRaise(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.lyingLegRaise, context.params);
  }

  /**
   * Bridge the hips lying on the back, knees bent.
   *
   * Each repetition lifts the hips in line with the thighs at `bridge<i>` and
   * lowers them at `lower<i>`.
   *
   * Scenarios:
   * 1. Two bridges that stay down for mountain climbers.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link mountainClimber}.
   * @mechanics delegated
   */
  export function gluteBridge(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.gluteBridge, context.params);
  }

  /**
   * Turn side to side in the leaning seat.
   *
   * Each repetition turns the trunk and the clasped hands to the left at
   * `left<i>` and to the right at `right<i>`, 0.6 s each, and the trunk faces
   * ahead again at `rested`.
   *
   * Scenarios:
   * 1. Six twists after bicycle crunches.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link mountainClimber}.
   * @mechanics delegated
   */
  export function russianTwist(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.russianTwist, context.params);
  }

  /**
   * Reach an arm and the other leg out on hands and knees.
   *
   * Each repetition reaches the right arm ahead and the left leg back at
   * `reachRight<i>`, returns at `returnRight<i>`, then the other pair at
   * `reachLeft<i>` and `returnLeft<i>`, 1.2 s each.
   *
   * Scenarios:
   * 1. Two bird dogs that stay down before a plank.
   *
   * @param context The standing or floor entry and the set.
   * @returns The prepared set on the support planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link mountainClimber}.
   * @mechanics delegated
   */
  export function birdDog(
    context: IAutoMovieMotionHumanActionContext<ISet>,
  ): IAutoMovieMotionHumanPrepared {
    return set(context, MAT_ROWS.birdDog, context.params);
  }

  /** Bound the set and plan the row's repetitions. */
  function set<Params>(
    context: IAutoMovieMotionHumanActionContext<Params>,
    row: IMatRow,
    params: ISet,
  ): IAutoMovieMotionHumanPrepared {
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      params.count,
    );
    const hold: number =
      params.hold === undefined
        ? 0
        : AutoMovieMotionHumanRefusal.Bound.least("hold", params.hold, 0, "s");
    const rest = matStances.rest(row.family);
    return planned(context, row.family, params.stay, [
      ...matStances.repeat(count, row.cycle, hold),
      ...(row.close === true ? [{ contacts: rest.contacts, prefer: rest.prefer, duration: 1, event: "rested" }] : []),
    ]);
  }

  /** Wrap the exercise's stances in the entry and exit its family needs. */
  function planned<Params>(
    context: IAutoMovieMotionHumanActionContext<Params>,
    family: MatFamily,
    stay: boolean | undefined,
    work: readonly IAutoMovieMotionHumanSupport.IStance[],
  ): IAutoMovieMotionHumanPrepared {
    const stances: IAutoMovieMotionHumanSupport.IStance[] = [
      ...matStances.enter(context.entry, family),
      ...work,
      ...(stay === true ? [] : matStances.leave(family)),
    ];
    return AutoMovieMotionHumanTerrain.support({
      ...context,
      params: { stances },
    });
  }
}
