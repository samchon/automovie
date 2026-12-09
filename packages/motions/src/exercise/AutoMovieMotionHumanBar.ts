import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { BAR_POSES } from "../internal/exercise-bar/BAR_POSES";
import type { IBarRepetition } from "../internal/exercise-bar/IBarRepetition";
import type { IBarStance } from "../internal/exercise-bar/IBarStance";
import { barStances } from "../internal/exercise-bar/barStances";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * Bar exercises over the hang planner ({@link AutoMovieMotionHumanBase.hang}):
 * pull-ups and chin-ups on an overhead bar, knee raises hanging from it or
 * supported on parallel bars, and dips.
 */
export namespace AutoMovieMotionHumanBar {
  /** A set on one overhead bar. */
  export interface IOverhead {
    /**
     * The bar's site, its +X along the bar. Stand under it facing its +Z;
     * the left hand takes the +X side.
     */
    bar: IAutoMovieMotionFrameTargetSite;

    /** Positive whole repetitions. */
    count: number;

    /** Stay on the bar at the end, for another set to follow; drop and stand when absent. */
    stay?: boolean;
  }

  /** A pull-up set: overhand and wide, or underhand and close for a chin-up. */
  export interface IPullUp extends IOverhead {
    /** `overhand` for a pull-up, `underhand` for a chin-up; `overhand` when absent. */
    grip?: "overhand" | "underhand";
  }

  /** A set on two parallel bars. */
  export interface IParallel {
    /** The bar on the performer's left, standing between them facing along them. */
    left: IAutoMovieMotionFrameTargetSite;

    /** The bar on the performer's right. */
    right: IAutoMovieMotionFrameTargetSite;

    /** Positive whole repetitions. */
    count: number;

    /** Stay in the support at the end; drop and stand when absent. */
    stay?: boolean;
  }

  /**
   * Do a set of pull-ups or chin-ups on an overhead bar.
   *
   * From standing under the bar the hands take it with the feet still down
   * (`grip`), and the feet leave the floor into the dead hang (`hang`). On a
   * bar already held at entry the set starts in the hang. Each repetition
   * pulls the chin to the bar at `top<i>` and lowers to the hang at
   * `bottom<i>`, one-based. The overhand pull-up takes the bar 0.6 m wide
   * with the elbows out; the underhand chin-up takes it 0.4 m wide with the
   * elbows down in front. Unless `stay` is set the feet come down with the
   * hands still on (`landed`) and the hands let go at `stood`.
   *
   * Scenarios:
   * 1. A gym-floor lifter mounts, pulls three times and stays for knee raises.
   * 2. A member takes chin-ups from standing and drops back to the floor.
   *
   * @param context The standing or hanging entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `count` when it is
   *   not a positive whole number, and `reach` as
   *   {@link AutoMovieMotionHumanBase.hang} when the bar is out of reach.
   * @mechanics delegated
   */
  export function pullUp(
    context: IAutoMovieMotionHumanActionContext<IPullUp>,
  ): IAutoMovieMotionHumanPrepared {
    const { bar, grip, stay }: IPullUp = context.params;
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      context.params.count,
    );
    const under: boolean = grip === "underhand";
    return overhead(
      context,
      barStances.grips(bar, under ? 0.4 : 0.6),
      stay,
      {
        out: "top",
        back: "bottom",
        reached: under ? BAR_POSES.chinTop : BAR_POSES.pullTop,
        rest: BAR_POSES.hang,
        going: 1,
        coming: 1.5,
      },
      count,
    );
  }

  /**
   * Raise the knees while hanging from an overhead bar.
   *
   * The bar is taken as {@link pullUp} takes it, 0.6 m wide, or held from
   * entry. Each repetition draws the thighs up level at `raised<i>` and lets
   * them down at `lowered<i>`, a provisional second each way. The drop is
   * as {@link pullUp}'s.
   *
   * Scenarios:
   * 1. After pull-ups that stayed on the bar, two knee raises and a drop.
   *
   * @param context The standing or hanging entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link pullUp}.
   * @mechanics delegated
   */
  export function hangingKneeRaise(
    context: IAutoMovieMotionHumanActionContext<IOverhead>,
  ): IAutoMovieMotionHumanPrepared {
    const { bar, stay }: IOverhead = context.params;
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      context.params.count,
    );
    return overhead(
      context,
      barStances.grips(bar, 0.6),
      stay,
      knees(BAR_POSES.hang, BAR_POSES.hangKnees),
      count,
    );
  }

  /**
   * Do a set of dips on parallel bars.
   *
   * From standing between the bars the palms press on them (`grip`) and the
   * body rises into the straight-arm support (`support`). On bars already
   * held at entry the set starts in the support. Each repetition lowers the
   * body, leaning forward, until the elbows are square at `bottom<i>` and
   * presses back to `top<i>`, 1.5 s down and 1 s up (provisional). Unless
   * `stay` is set the feet come down with the palms still on (`landed`) and
   * the hands let go at `stood`.
   *
   * Scenarios:
   * 1. A gym-floor member mounts the dip station, dips four times and stays
   *    for a supported knee raise.
   *
   * @param context The standing or supported entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link pullUp}.
   * @mechanics delegated
   */
  export function dip(
    context: IAutoMovieMotionHumanActionContext<IParallel>,
  ): IAutoMovieMotionHumanPrepared {
    const { left, right, stay }: IParallel = context.params;
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      context.params.count,
    );
    return parallel(
      context,
      barStances.presses(left, right),
      stay,
      {
        out: "bottom",
        back: "top",
        reached: BAR_POSES.dip,
        rest: BAR_POSES.support,
        going: 1.5,
        coming: 1,
      },
      count,
    );
  }

  /**
   * Raise the knees in the straight-arm support on parallel bars.
   *
   * The bars are taken as {@link dip} takes them, or held from entry. Each
   * repetition draws the thighs up level at `raised<i>` and lets them down
   * at `lowered<i>`, a provisional second each way. The drop is as
   * {@link dip}'s.
   *
   * Scenarios:
   * 1. After dips that stayed in the support, one knee raise and a drop.
   *
   * @param context The standing or supported entry and the set.
   * @returns The prepared set on the hang planner's clock.
   * @throws {AutoMovieMotionHumanRefusal} As {@link pullUp}.
   * @mechanics delegated
   */
  export function supportedKneeRaise(
    context: IAutoMovieMotionHumanActionContext<IParallel>,
  ): IAutoMovieMotionHumanPrepared {
    const { left, right, stay }: IParallel = context.params;
    const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
      "count",
      context.params.count,
    );
    return parallel(
      context,
      barStances.presses(left, right),
      stay,
      knees(BAR_POSES.support, BAR_POSES.supportKnees),
      count,
    );
  }

  /** A knee raise's repetition from a resting posture. */
  function knees(
    rest: IBarRepetition["rest"],
    reached: IBarRepetition["reached"],
  ): IBarRepetition {
    return {
      out: "raised",
      back: "lowered",
      reached,
      rest,
      going: 1,
      coming: 1,
    };
  }

  /** A set hanging from an overhead bar. */
  function overhead(
    context: IAutoMovieMotionHumanActionContext,
    hands: readonly IAutoMovieMotionHumanBase.IHold[],
    stay: boolean | undefined,
    rep: IBarRepetition,
    count: number,
  ): IAutoMovieMotionHumanPrepared {
    const soles: IAutoMovieMotionHumanBase.IHold[] = barStances.feet(
      sole(context),
    );
    return planned(context, [
      ...(barStances.held(context.entry)
        ? []
        : barStances.mount(hands, soles, BAR_POSES.reach, BAR_POSES.hang, "hang")),
      ...barStances.repeat(hands, count, rep),
      ...(stay === true ? [] : barStances.dismount(hands, soles, BAR_POSES.reach)),
    ], stay);
  }

  /** A set supported on two parallel bars. */
  function parallel(
    context: IAutoMovieMotionHumanActionContext,
    hands: readonly IAutoMovieMotionHumanBase.IHold[],
    stay: boolean | undefined,
    rep: IBarRepetition,
    count: number,
  ): IAutoMovieMotionHumanPrepared {
    const soles: IAutoMovieMotionHumanBase.IHold[] = barStances.feet(
      sole(context),
    );
    return planned(context, [
      ...(barStances.held(context.entry)
        ? []
        : barStances.mount(hands, soles, BAR_POSES.press, BAR_POSES.support, "support")),
      ...barStances.repeat(hands, count, rep),
      ...(stay === true ? [] : barStances.dismount(hands, soles, BAR_POSES.press)),
    ], stay);
  }

  /** Both soles where the entry stands them, world metres. */
  function sole(
    context: IAutoMovieMotionHumanActionContext,
  ): [IAutoMovieVector3, IAutoMovieVector3] {
    const at = (site: string): IAutoMovieVector3 =>
      AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "site", site } })(
        0,
      ).position;
    return [at("soleLeft"), at("soleRight")];
  }

  /** Clock the stances, one fixed phase each, and hang the body through them. */
  function planned(
    context: IAutoMovieMotionHumanActionContext,
    stances: readonly IBarStance[],
    stay: boolean | undefined,
  ): IAutoMovieMotionHumanPrepared {
    const last: string = stances.at(-1)!.event;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: stances[0]!.seconds, event: false, fixed: true },
        ...stances.map(({ event }, i: number) => ({
          name: event,
          length: stances[i + 1]?.seconds ?? 0,
          fixed: true,
        })),
      ],
    });
    const cuts: IAutoMovieMotionHumanPreparedCuts = {
      any: [
        {
          window: { start: last, end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: [stay === true ? "grip" : "stanceFoot"],
        },
      ],
    };
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.hang(context, {
        phases,
        stances: stances.map(({ event, stance }: IBarStance) => ({
          ...stance,
          time: event,
        })),
      }),
      parts: [],
      interrupts: cuts,
    });
  }
}
