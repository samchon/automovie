import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrabWalk,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRoll,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../authoring/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanVariation } from "../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { lieDownRoutes } from "./internal/lieDownRoutes";

/**
 * The floor templates: going down to the floor, moving over it and lying on a
 * surface. Play each template with `AutoMovieMotionHumanChain.play`.
 */
export namespace AutoMovieMotionHumanFloor {
  /** Authored seconds for transferring from standing to hands and knees. */
  export interface ICrawlDown {
    /** Positive seconds from entry until both palms plant. */
    toPalms: number;

    /** Positive seconds from palm contact until the body settles. */
    settle: number;

    /** Seconds to hold the settled stance, zero when absent. */
    hold?: number;
  }

  /**
   * Lower from standing to hands and knees on level ground.
   *
   * The knees take weight before the hands plant at `palms`. `down` marks the
   * settled crouched base. Its contact windows continue through the hold, and
   * a crawl may take over from `down`. The authored seconds stay fixed under
   * skill, seed and tempo.
   *
   * @param context The standing entry and the authored descent and hold.
   * @returns The prepared descent with `down` decisive.
   * @throws {AutoMovieMotionHumanRefusal} `base` for a nonstanding entry,
   *   `affordance` for raised or moving support, and `parameter` for a
   *   negative phase length or a palm cue at the start or end of the descent.
   * @see https://github.com/mit-biomimetics/Cheetah-Software/blob/c71c5a1/user/MIT_Controller/FSM_States/FSM_State_RecoveryStand.cpp#L104-L121
   */
  export function crawlDown(
    context: IAutoMovieMotionHumanActionContext<ICrawlDown>,
  ): IAutoMovieMotionHumanPrepared {
    const { toPalms, settle, hold }: ICrawlDown = context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "lower" | "palms" | "down" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "lower", length: toPalms, fixed: true, event: false },
          { name: "palms", length: settle, fixed: true },
          { name: "down", length: hold ?? 0, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.crawlDown(context, {
        phases,
        start: "lower",
        palms: "palms",
        end: "down",
      }),
      parts: [],
      family: "crawlDown",
      decisive: "down",
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "crawl",
            window: { start: "down", end: 1 },
            blend: "deliberate",
          },
        ],
      }),
    });
  }

  /**
   * Crawl along the entry heading for a whole number of cycles.
   *
   * Use `knees` for hands and knees, `bear` for hands and feet, or
   * `inchworm` to walk the hands out to a plank, draw the feet in and
   * rise. The default is three hands-and-knees cycles. The diagonal cycle
   * is provisionally 1.2 s at a 0.93 m hip and scales with the square root
   * of hip height. The base command applies manner and supplies the
   * liftoff and touchdown cues. `down` is decisive for the diagonal rows.
   * Patrick, Noah and Yang observed diagonal pairing among human crawl
   * coordination patterns.
   *
   * @param context The entry, crawl pattern, count and optional balance.
   * @returns The prepared crawl with its gait clock and support windows.
   * @throws {AutoMovieMotionHumanRefusal} As {@link AutoMovieMotionHumanBase.crawl}
   *   refuses an unsupported entry, invalid count or infeasible stance.
   * @see https://doi.org/10.1152/jn.91125.2008
   */
  export function crawl(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const base: ReturnType<typeof AutoMovieMotionHumanBase.crawl> =
      AutoMovieMotionHumanBase.crawl(context, context.params);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "crawling", length: base.end, fixed: true, event: false },
        ],
      }),
      base,
      parts: [],
      interrupts: {},
      ...(context.params.kind === "inchworm" ? {} : { decisive: "down" }),
    });
  }

  /**
   * Crawl on the hands and feet with the knees held above the floor.
   *
   * @param context The entry, count, manner and optional balance.
   * @returns The bear row of {@link crawl}, ending crouched.
   * @throws {AutoMovieMotionHumanRefusal} As {@link crawl}.
   */
  export function bearCrawl(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
  ): IAutoMovieMotionHumanPrepared {
    return crawl({ ...context, params: { ...context.params, kind: "bear" } });
  }

  /**
   * Walk the hands out and the feet in, then rise to standing.
   *
   * @param context The entry, count, manner and optional balance.
   * @returns The inchworm row of {@link crawl}, with its plank and fold cues.
   * @throws {AutoMovieMotionHumanRefusal} As {@link crawl}.
   */
  export function inchworm(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
  ): IAutoMovieMotionHumanPrepared {
    return crawl({ ...context, params: { ...context.params, kind: "inchworm" } });
  }

  /**
   * Lower to the floor and hold the chosen posture.
   *
   * To lie face down, kneel, place both hands and lower onto the front.
   * A kneeling or crouched entry skips the kneel. The modeled descent reverses
   * components of VanSant's floor rise (1988, Phys Ther 68:185-192,
   * doi:10.1093/ptj/68.2.185). Each stage uses a provisional 1.2 s, varied by
   * the performer's skill and seed and scaled by `manner`.
   *
   * The prone route emits `getDown`, `kneeContact` when entered standing,
   * `handsDown`, `prone` and `settled`. The `prone` and `settled` cues share
   * the instant the face-down hold starts. The base posture track supplies
   * that held pose at the terminal second. The `getUp` interrupt window runs
   * from `settled` to the action end.
   *
   * @param context The entry posture and authored position, hold and manner.
   * @returns The prepared motion, ending lying or seated.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `hold` below zero,
   *   or `base` on entry other than standing, kneeling or crouched.
   */
  export function lieDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieDown.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const position: IAutoMovieMotionHumanLieDown.Position =
      context.params.kind ?? "supine";
    const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
      "hold",
      context.params.hold ?? 2,
      0,
      "s",
    );
    const low: boolean = context.entry.base.kind !== "standing";
    const route: readonly (readonly [IAutoMovieMotionHumanBase.FloorPosture, string])[] =
      lieDownRoutes[position].filter(([posture]) => !(low && posture === "kneel"));
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        ...(context.params.manner === undefined
          ? {}
          : { manner: context.params.manner }),
        phases: [
          { name: "getDown", length: { type: "range", range: LIE_DOWN_STAGE } },
          ...route.slice(0, -1).map(
            ([, name]): IAutoMovieMotionHumanPhases.IPhase<string> => ({
              name,
              length: { type: "range", range: LIE_DOWN_STAGE },
            }),
          ),
          { name: route.at(-1)![1], length: 0 },
          { name: "settled", length: hold, still: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "crawl",
            window: { start: "settled", end: 1 },
            blend: 0.4,
          },
          ...(position === "prone"
            ? [
                {
                  target: "getUp",
                  window: { start: "settled", end: 1 },
                  blend: "deliberate",
                } as const,
              ]
            : []),
        ],
      }),
      phases,
      base: AutoMovieMotionHumanBase.lieDown(context, {
        phases,
        start: "getDown",
        route: route.map(
          ([posture, time]): IAutoMovieMotionHumanBase.IFloorStage<string> => ({
            posture,
            time,
          }),
        ),
      }),
      decisive: "settled",
      parts: [],
    });
  }

  /**
   * Lie down and hold the selected posture for three seconds.
   *
   * @param context The entry, optional lying position and manner.
   * @returns The three-second hold row of {@link lieDown}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link lieDown}.
   */
  export function lieStill(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanLieDown.IParams, "hold">>,
  ): IAutoMovieMotionHumanPrepared {
    return lieDown({ ...context, params: { ...context.params, hold: 3 } });
  }

  /**
   * Sit on the floor with both legs extended and hold for three seconds.
   *
   * @param context The entry and manner.
   * @returns The long-sit row of {@link lieDown}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link lieDown}.
   */
  export function sitOnFloor(
    context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
  ): IAutoMovieMotionHumanPrepared {
    return lieStill({ ...context, params: { ...context.params, kind: "sitLong" } });
  }

  /**
   * Sit cross-legged on the floor and hold for three seconds.
   *
   * @param context The entry and manner.
   * @returns The cross-legged row of {@link lieDown}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link lieDown}.
   */
  export function sitCrossLegged(
    context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
  ): IAutoMovieMotionHumanPrepared {
    return lieStill({ ...context, params: { ...context.params, kind: "sitCrossed" } });
  }

  /**
   * Sit with both legs folded to one side and hold for three seconds.
   *
   * @param context The entry and manner.
   * @returns The side-sit row of {@link lieDown}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link lieDown}.
   */
  export function sitSideways(
    context: IAutoMovieMotionHumanActionContext<Pick<IAutoMovieMotionHumanLieDown.IParams, "manner">>,
  ): IAutoMovieMotionHumanPrepared {
    return lieStill({ ...context, params: { ...context.params, kind: "sitSide" } });
  }

  /**
   * Crouch, tuck and roll forward, then rise.
   *
   * @param context The entered performer.
   * @returns The forward row of {@link roll}, with its tuck and rise cues.
   * @throws {AutoMovieMotionHumanRefusal} As {@link roll}.
   */
  export function forwardRoll(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    return roll({ ...context, params: { direction: "forward" } });
  }

  /**
   * Crouch, tuck and roll backward, then rise.
   *
   * @param context The entered performer.
   * @returns The backward row of {@link roll}, with its tuck and rise cues.
   * @throws {AutoMovieMotionHumanRefusal} As {@link roll}.
   */
  export function backwardRoll(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    return roll({ ...context, params: { direction: "backward" } });
  }

  /**
   * Rise from the floor to standing.
   *
   * From the front, press through both palms, move onto hands and knees,
   * half-kneel and stand. An entry on hands and knees starts at the half kneel.
   * From the back, the default is to sit and squat. Set `pattern` to `rotation`
   * to roll onto the front and rise through the same route.
   *
   * VanSant (1988, Phys Ther 68:185) describes the two patterns. Ulbrich et al.
   * (2000, J Am Geriatr Soc 48:1626) measured 2.6 s for young adults rising
   * from supine. The relative timing of the stances is provisional.
   *
   * Emits each arrival cue and ends at `standing`, the decisive instant.
   *
   * @param context The displayed floor entry, pattern, leading foot and manner.
   * @returns The prepared motion, ending standing.
   * @throws {AutoMovieMotionHumanRefusal} `base` on an unsupported entry.
   */
  export function getUp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGetUp.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const kind: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
    const supine: boolean =
      kind === "lying" &&
      Math.abs(AutoMovieMotionHumanPose.lain(context.entry.posture).turn) < 90;
    const pattern: IAutoMovieMotionHumanGetUp.Pattern = supine
      ? (context.params.pattern ?? "symmetric")
      : "rotation";
    const whole: readonly IRiseStage[] = RISE_ROUTES[pattern];
    const route: readonly IRiseStage[] =
      kind !== "lying" ? whole.slice(3) : supine ? whole : whole.slice(1);
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        ...(context.params.manner === undefined
          ? {}
          : { manner: context.params.manner }),
        phases: [
          { name: "rising", length: route[0]!.length, event: false },
          ...route.slice(1).map(
            (stage: IRiseStage, index: number): IAutoMovieMotionHumanPhases.IPhase<string> => ({
              name: route[index]!.event,
              length: stage.length,
            }),
          ),
          { name: route.at(-1)!.event, length: 0 },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {
        any: [
          { window: { start: "standing", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      phases,
      base: AutoMovieMotionHumanBase.getUp(context, {
        phases,
        start: "rising",
        route: route.map(
          ({ stage, event }: IRiseStage): IAutoMovieMotionHumanBase.IRiseStage<string> => ({
            stage,
            time: event,
          }),
        ),
        ...(context.params.lead === undefined ? {} : { lead: context.params.lead }),
      }),
      decisive: "standing",
      parts: [],
    });
  }

  /**
   * Roll over the floor, forward or backward, from a crouch back to a crouch.
   *
   * The body crouches, tucks, turns over and rises over
   * `AutoMovieMotionHumanBase.roll`. The crouch and the rise each take the
   * roll's crouch time and the turn its turn time, read at the performer's
   * skill and scattered per occurrence (provisional, missing: crouch, rise and
   * turn timing in floor rolls).
   *
   * Events: `tucked`, `over`, `rolled` and `risen`.
   *
   * @param context The occurrence, with the roll's `direction` (`forward` when
   *   absent).
   * @returns The prepared motion.
   */
  export function roll(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoll.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const crouch: IAutoMovieMotionHumanVariation.IRange = {
      key: "roll.crouch",
      novice: AutoMovieMotionHumanBase.ROLL.CROUCH,
      elite: AutoMovieMotionHumanBase.ROLL.CROUCH,
      unit: "s",
      source: { type: "provisional", missing: "crouch and rise timing in floor rolls" },
      axis: "timing",
      scatter: [0.12, 0.05],
    };
    const turn: IAutoMovieMotionHumanVariation.IRange = {
      key: "roll.turn",
      novice: AutoMovieMotionHumanBase.ROLL.TURN / 2,
      elite: AutoMovieMotionHumanBase.ROLL.TURN / 2,
      unit: "s",
      source: {
        type: "provisional",
        missing: "turn timing in forward and backward floor rolls",
      },
      axis: "timing",
      scatter: [0.12, 0.05],
    };
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "tucked" | "over" | "rolled" | "risen" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "crouching", length: { type: "range", range: crouch }, event: false, fixed: true },
        { name: "tucked", length: { type: "range", range: turn }, fixed: true },
        { name: "over", length: { type: "range", range: turn }, fixed: true },
        { name: "rolled", length: { type: "range", range: crouch }, fixed: true },
        { name: "risen", length: 0 },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {
        any: [{ window: { start: "risen", end: 1 }, kind: "inertialize", entry: 0 }],
      },
      phases,
      base: AutoMovieMotionHumanBase.roll(context, {
        phases,
        start: "start",
        tucked: "tucked",
        rolled: "rolled",
        risen: "risen",
        ...(context.params.direction === undefined
          ? {}
          : { direction: context.params.direction }),
      }),
      parts: [],
    });
  }

  /**
   * Walk chest-up on the hands and feet to a place on the floor.
   *
   * The body lowers onto the four supports, then walks its cycles to `to` over
   * `AutoMovieMotionHumanBase.crabWalk`, whose cycle count the distance sets
   * (`AutoMovieMotionHumanBase.crabCycles`). The settle and each cycle are read
   * at the performer's skill and scattered per occurrence (provisional,
   * missing: timing of the shift onto the four supports and stride periods
   * during chest-up crawling).
   *
   * Events: `settled` on the four supports and `arrived`.
   *
   * @param context The occurrence, with the destination `to` and the walk's
   *   options.
   * @returns The prepared motion.
   */
  export function crabWalk(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrabWalk.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const cycle: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, {
        range: {
          key: "crabWalk.cycle",
          novice: AutoMovieMotionHumanBase.CRAB.CYCLE,
          elite: AutoMovieMotionHumanBase.CRAB.CYCLE,
          unit: "s",
          source: { type: "provisional", missing: "stride periods during chest-up crawling" },
          axis: "timing",
          scatter: [0.12, 0.05],
        },
      });
    const phases: IAutoMovieMotionHumanPhases<"start" | "settled" | "arrived"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "lowering",
            length: {
              type: "range",
              range: {
                key: "crabWalk.settle",
                novice: AutoMovieMotionHumanBase.CRAB.SETTLE,
                elite: AutoMovieMotionHumanBase.CRAB.SETTLE,
                unit: "s",
                source: {
                  type: "provisional",
                  missing: "timing of the shift onto the four support points",
                },
                axis: "timing",
                scatter: [0.12, 0.05],
              },
            },
            event: false,
            fixed: true,
          },
          {
            name: "settled",
            length: cycle.value * AutoMovieMotionHumanBase.crabCycles(context, context.params.to),
            fixed: true,
          },
          { name: "arrived", length: 0 },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {
        getUp: [
          {
            window: { start: "settled", end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
      },
      phases,
      base: AutoMovieMotionHumanBase.crabWalk(context, {
        ...context.params,
        phases,
        start: "start",
        settled: "settled",
        arrived: "arrived",
      }),
      parts: [],
    });
  }

  /**
   * Lie down on a raised surface from sitting on its edge, or sit back up.
   *
   * The body lowers from the edge seat to `position` (supine by way of the
   * side, as adults do; `lateral` directly), or rises from lying back to the
   * edge seat (`rise`), over `AutoMovieMotionHumanBase.lieOn`. Each stage takes
   * about 1.2 s, read at the performer's skill and scattered per occurrence
   * (provisional, missing: timing and trial variation as adults move between an
   * edge seat and lying), and the end is held `hold` seconds (0 when absent).
   *
   * Events: `lateral` when passed, the arrival (`supine`, `lateral` or
   * `seated`) and `settled`, the decisive instant.
   *
   * @param context The occurrence, with the `prop`, its `edge` and `surface`,
   *   the `position`, `rise`, `hold` and `manner`.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `hold`) for a
   *   negative hold; give 0 or more.
   */
  export function lieOnSurface(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieOnSurface>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanLieOnSurface = context.params;
    const hold: number = AutoMovieMotionHumanRefusal.Bound.least("hold", p.hold ?? 0, 0, "s");
    const from: "lowering" | "sitUp" = p.rise === true ? "sitUp" : "lowering";
    const end: "lateral" | "supine" | "seated" =
      p.rise === true ? "seated" : (p.position ?? "supine");
    const viaSide: boolean = (p.position ?? "supine") === "supine";
    const stage: IAutoMovieMotionHumanPhases.Length = {
      type: "range",
      range: {
        key: "lieOnSurface.stage",
        novice: 1.2,
        elite: 1.2,
        unit: "s",
        source: {
          type: "provisional",
          missing: "timing and trial variation as adults move between an edge seat and lying",
        },
        axis: "timing",
        scatter: [0.12, 0.05],
      },
    };
    const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(
      context,
      {
        ...(p.manner === undefined ? {} : { manner: p.manner }),
        phases: [
          { name: from, length: stage },
          ...(viaSide ? [{ name: "lateral", length: stage }] : []),
          { name: end, length: 0 },
          { name: "settled", length: hold, still: true },
        ],
      },
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: {
        any: [{ window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 }],
      },
      phases,
      base: AutoMovieMotionHumanBase.lieOn(context, {
        phases,
        start: from,
        times: viaSide ? ["lateral", end] : [end],
        prop: p.prop,
        edge: p.edge,
        ...(p.surface === undefined ? {} : { surface: p.surface }),
        ...(p.position === undefined ? {} : { position: p.position }),
        ...(p.rise === undefined ? {} : { rise: p.rise }),
      }),
      parts: [],
      decisive: "settled",
    });
  }
}

/** Provisional descent timing for each stance transition. */
const LIE_DOWN_STAGE: IAutoMovieMotionHumanVariation.IRange = {
  key: "lieDown.stage",
  novice: 1.2,
  elite: 1.2,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the duration of each component of an adult's descent to the floor, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};

/** Mean seconds from supine to standing (Ulbrich et al. 2000). */
const RISE_SECONDS: number = 2.6;

/** Provisional equal division among the three symmetrical stances. */
const SYMMETRIC_STAGE: number = RISE_SECONDS / 3;

/** Provisional equal division among four stances, with one split at the palms. */
const ROTATION_STAGE: number = RISE_SECONDS / 4;

/** Arrival cue and timing range of a rise stage. */
interface IRiseStage {
  stage: IAutoMovieMotionHumanBase.RiseStage;
  event: string;
  length: IAutoMovieMotionHumanPhases.Length;
}

/** The two routes from the back, including the roll before a prone rise. */
const RISE_ROUTES: Readonly<
  Record<IAutoMovieMotionHumanGetUp.Pattern, readonly IRiseStage[]>
> = {
  symmetric: [
    riseStage("sit", "seated", SYMMETRIC_STAGE),
    riseStage("squat", "squatting", SYMMETRIC_STAGE),
    riseStage("stood", "standing", SYMMETRIC_STAGE),
  ],
  rotation: [
    riseStage("prone", "prone", ROTATION_STAGE),
    riseStage("palmsDown", "palmsDown", ROTATION_STAGE / 2),
    riseStage("quadruped", "handsAndKnees", ROTATION_STAGE / 2),
    riseStage("halfKneel", "halfKneeling", ROTATION_STAGE),
    riseStage("stood", "standing", ROTATION_STAGE),
  ],
};

/** Time each rise stage on its own variation key. */
function riseStage(
  stage: IAutoMovieMotionHumanBase.RiseStage,
  event: string,
  duration: number,
): IRiseStage {
  return {
    stage,
    event,
    length: {
      type: "range",
      range: {
        key: `getUp.${stage}`,
        novice: duration,
        elite: duration,
        unit: "s",
        source: {
          type: "provisional",
          missing:
            "each stance's share of a rise from the floor (the whole is Ulbrich et al. 2000's 2.6 s for young adults), and its spread across skill and trials",
        },
        axis: "timing",
        scatter: [0.12, 0.05],
      },
    },
  };
}
