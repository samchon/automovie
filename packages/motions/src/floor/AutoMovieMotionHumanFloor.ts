import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrabWalk,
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
import { AutoMovieMotionHumanVariation } from "../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The floor templates: going down to the floor, moving over it and lying on a
 * surface. Each returns its prepared motion; its descriptor is its row of
 * `AutoMovieMotionHumanFloorTable`.
 */
export namespace AutoMovieMotionHumanFloor {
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
