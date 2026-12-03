import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCrossAnkleOverKnee,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSeatedHeelBounce,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Sit, rise or move along a seat. */
export namespace AutoMovieMotionHumanSeatedTransitions {
  /** A seated rise with named cue seconds. */
  export interface IRise {
    /** The second the seat stops bearing. */
    seatOff: number;

    /** The second standing is established. */
    standing: number;

    /** The whole action's seconds, including any hold in standing. */
    seconds: number;

    /** The hands push from the thighs when no surface is specified. */
    push?: "thighs" | "armrests";
  }

  /** A shift along the current seat with named cue seconds. */
  export interface IShift extends Omit<
    IAutoMovieMotionHumanBase.IScoot,
    "phases" | "times"
  > {
    /** The second the hips lift. */
    seatOff: number;

    /** The second the hips reseat. */
    seatContact: number;

    /** The whole action's seconds, including any hold on the seat. */
    seconds: number;
  }

  /**
   * Lowers the performer onto a chair, bench or stool and holds the seat.
   *
   * Face within 20 degrees of the seat's heading. The trunk flexes forward
   * as the hips lower, following the stand-to-sit phases measured by Kralj,
   * Jaeger and Munih (1990). The seating command uses a provisional contact
   * at 75% of the descent and keeps the authored hold in seconds.
   * The same command mounts a high or astride seat on its own fitted clock.
   *
   * `commit` closes the cut to `stand`. `seatContact` opens the cut to
   * `rise` and begins seat bearing. `seated` opens the cut to `shift`.
   *
   * @param context The entered performer, seat and seated posture options.
   * @returns Seat and limb supports on the fitted clock, ending seated.
   * @throws {AutoMovieMotionHumanRefusal} When the seat is too low or out of
   *   reach, the entry faces too far aside, a requested lean lacks a backrest,
   *   or the hold cannot accommodate the requested leg posture.
   * @see https://doi.org/10.1016/0021-9290(90)90005-N
   */
  export function sit(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const seating: IAutoMovieMotionHumanBase.IPreparedSeating =
      AutoMovieMotionHumanBase.prepareSeating(context, context.params);
    const phases: IAutoMovieMotionHumanPhases<"sit" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "sit", length: seating.end, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: seating.part,
      parts: [],
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "stand",
            window: { start: 0, end: "commit" },
            blend: "deliberate",
          },
          {
            target: "rise",
            window: { start: "seatContact", end: 1 },
            blend: "deliberate",
          },
          { target: "shift", window: { start: "seated", end: 1 } },
        ],
      }),
      ...(seating.decisive === undefined ? {} : { decisive: seating.decisive }),
    });
  }

  /**
   * Mounts a high or astride seat, including a seat on a moving carrier.
   *
   * Supply the seat at its action-entry position and name the carrier in
   * `seat.carrier` when it owns the seat. Seat bearing follows that carrier
   * from `seatContact`. Floor plants stay on the floor until release.
   * The mount route applies above 1.2 times the body's popliteal height
   * or when the seat is astride. A lower chair uses the descent in {@link sit}.
   * An astride mount can bear first on its near footrest while the other
   * leg crosses, following Geutjens, Clayton and Kuhnke (2008).
   * The mount uses provisional timing and the cut windows of {@link sit}.
   *
   * @param context The performer, seat, optional carrier and seated hold.
   * @returns The fitted seat transfer, ending seated.
   * @throws {AutoMovieMotionHumanRefusal} As {@link sit}, or for a mount
   *   started on a side the seat excludes.
   * @see https://doi.org/10.1016/j.tvjl.2007.03.025
   */
  export function sitCarried(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return sit(context);
  }

  /**
   * Rise from a stationary seat onto the grounded feet.
   *
   * `seatOff` releases the seat and `standing` is decisive. The planted
   * stance can pass into a stand or walk from `standing`.
   *
   * @param context The seated entry, push preference and authored seconds.
   * @returns The prepared seat release and standing stance.
   * @throws {AutoMovieMotionHumanRefusal} For invalid timing, unavailable
   *   hand supports, or a seat that needs a dismount.
   */
  export function rise(
    context: IAutoMovieMotionHumanActionContext<IRise>,
  ): IAutoMovieMotionHumanPrepared {
    const { seatOff, standing, seconds, push }: IRise = context.params;
    const phases: IAutoMovieMotionHumanPhases<SeatCue<"standing">> =
      seatPhases(context, seatOff, "standing", standing, seconds);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.standUp(context, {
        phases,
        times: { seatOff: "seatOff", standing: "standing" },
        ...(push === undefined ? {} : { push }),
      }),
      parts: [],
      family: "rise",
      decisive: "standing",
      interrupts: RISE_CUTS,
    });
  }

  /**
   * Shift one place along the current stationary seat.
   *
   * Follow the authored `seatOff` and `seatContact` cues. The decisive
   * `seatContact` opens a cut into another shift or rise.
   *
   * @param context The seated entry, shift direction and authored seconds.
   * @returns The prepared shift and reseated stance.
   * @throws {AutoMovieMotionHumanRefusal} For invalid timing, a moving seat,
   *   or a shift beyond the reach of the feet.
   */
  export function shift(
    context: IAutoMovieMotionHumanActionContext<IShift>,
  ): IAutoMovieMotionHumanPrepared {
    const { seatOff, seatContact, seconds, side, by }: IShift = context.params;
    const phases: IAutoMovieMotionHumanPhases<SeatCue<"seatContact">> =
      seatPhases(context, seatOff, "seatContact", seatContact, seconds);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.scoot(context, {
        phases,
        times: { seatOff: "seatOff", seatContact: "seatContact" },
        by,
        ...(side === undefined ? {} : { side }),
      }),
      parts: [],
      family: "shift",
      decisive: "seatContact",
      interrupts: SHIFT_CUTS,
    });
  }

  /**
   * Rest one ankle across the other knee and return it to the floor.
   *
   * Start seated with both feet on the ground. The seat and the opposite
   * foot keep their supports. `ankleContact` begins the hold, `ankleRelease`
   * starts the return, and `footDown` opens the cuts into a rise or a repeat.
   * The lift and return each use a provisional 0.85 s at normal tempo.
   *
   * @param context The seated entry, raised side and authored hold seconds.
   * @returns The prepared cross and return, ending on the entered seat.
   * @throws {AutoMovieMotionHumanRefusal} For an incompatible seat or entry,
   *   an unreachable knee or sweep, or an invalid hold or travel time.
   * @see https://doi.org/10.1186/s12891-021-04487-z
   */
  export function crossAnkleOverKnee(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossAnkleOverKnee>,
  ): IAutoMovieMotionHumanPrepared {
    const side: AutoMovieHumanSide = context.params.side ?? "right";
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
      "seconds", context.params.hold ?? 1, 0, "s",
    );
    const travel: number = 0.85 * (context.tempo ?? 1);
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "lift" | "ankleContact" | "ankleRelease" | "footDown" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: travel, fixed: true, event: false },
        { name: "ankleContact", length: hold, fixed: true, event: false },
        { name: "ankleRelease", length: travel, fixed: true, event: false },
        { name: "footDown", length: 0, event: false },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [AutoMovieMotionHumanReach.leg(context, {
        phases,
        type: "ankleCross",
        side,
        target: { type: "segment", link: `${other}UpperLeg`, share: 1 },
        contact: "ankleContact",
        release: "ankleRelease",
        back: "footDown",
      })],
      family: "crossAnkleOverKnee",
      decisive: "ankleContact",
      accepts: ANKLE_CROSS_ACCEPTS,
      interrupts: ANKLE_CROSS_CUTS,
    });
  }

  /**
   * Raise and return the heel for a stated number of beats while seated.
   *
   * Enter on a stationary seat with both feet planted. The moving foot
   * rocks by the authored angle around its planted ball, and the other foot
   * stays down. `heelPeak` marks the first peak and `heelDown` enables the
   * cuts into a rise or another set of beats. Cadence stays in film seconds.
   *
   * @param context The seated entry, foot, count, cadence and rocker angle.
   * @returns The prepared beats and their retained seat and foot supports.
   * @throws {AutoMovieMotionHumanRefusal} For a missing or moving seat,
   *   unplanted feet, invalid timing, or an unreachable rocker angle.
   * @see https://doi.org/10.1038/s41598-019-43824-0
   */
  export function seatedHeelBounce(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSeatedHeelBounce>,
  ): IAutoMovieMotionHumanPrepared {
    const { side, count, cadence, amplitude }: IAutoMovieMotionHumanSeatedHeelBounce =
      context.params;
    const duration: number = AutoMovieMotionHumanFoot.bounceDuration({ count, rate: cadence });
    const entered: IAutoMovieMotionHumanBase = AutoMovieMotionHumanEntry.base(context, ["seated"]);
    AutoMovieMotionHumanEntry.planted(context);
    admitHeelBounceSupports(context, duration);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "bounce", length: duration, fixed: true, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: {
        ...AutoMovieMotionHumanBase.entered(context, { phases }),
        ends: entered,
      },
      parts: [AutoMovieMotionHumanFoot.bounce(context, {
        phases,
        side,
        count,
        angle: amplitude,
        start: "start",
        end: "end",
      })],
      family: "seatedHeelBounce",
      decisive: "heelDown",
      interrupts: HEEL_BOUNCE_CUTS,
    });
  }
}

type SeatCue<Arrive extends "standing" | "seatContact"> =
  | "start"
  | "prepare"
  | "seatOff"
  | Arrive
  | "end";

/** Pin the release, arrival and end on the same authored clock. */
function seatPhases<Arrive extends "standing" | "seatContact">(
  context: IAutoMovieMotionHumanActionContext,
  seatOff: number,
  arrive: Arrive,
  at: number,
  seconds: number,
): IAutoMovieMotionHumanPhases<SeatCue<Arrive>> {
  return AutoMovieMotionHumanPhases.sequence<"prepare" | "seatOff" | Arrive>(context, {
    phases: [
      { name: "prepare", length: seatOff, fixed: true, event: false },
      { name: "seatOff", length: { type: "at", time: at }, event: false },
      { name: arrive, length: { type: "at", time: seconds }, event: false },
    ],
  });
}

/** The held seated base requires the three entry supports to stay in place. */
function admitHeelBounceSupports(context: IAutoMovieMotionHumanActionContext, duration: number): void {
  const stationary: Map<string, boolean> = new Map();
  for (const part of ["seat", "leftFoot", "rightFoot"] as const) {
    const contact: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, part);
    const support: IAutoMovieMotionHumanEntryState.ISupport["support"] | undefined =
      contact?.kind === (part === "seat" ? "seat" : "plant") ? contact.support : undefined;
    if (support?.kind === "ground") continue;
    if (support?.kind === "prop") {
      let fixed: boolean | undefined = stationary.get(support.subject);
      if (fixed === undefined) {
        const reader: IAutoMovieMotionHumanPropReader = context.prop(support.subject);
        fixed = reader.restsThrough?.(context.offset + duration) ?? false;
        stationary.set(support.subject, fixed);
      }
      if (fixed) continue;
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: part,
      reason: "the heel bounce needs a stationary chair and two stationary foot supports",
      fix: "finish sitting with both feet flat before bouncing a heel",
    });
  }
}

const RISE_CUTS: IAutoMovieMotionHumanPreparedCuts = AutoMovieMotionHumanCut.table({
  rows: [
    { target: "stand", window: { start: "standing", end: 1 }, keep: ["stanceFoot"] },
    { target: "walk", window: { start: "standing", end: 1 }, keep: ["stanceFoot"] },
  ],
});

const SHIFT_CUTS: IAutoMovieMotionHumanPreparedCuts = AutoMovieMotionHumanCut.table({
  rows: [
    { target: "rise", window: { start: "seatContact", end: 1 } },
    { target: "shift", window: { start: "seatContact", end: 1 } },
  ],
});

const ANKLE_CROSS_ACCEPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "sit", window: { start: "seated", end: 1 } }],
  });

const ANKLE_CROSS_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "rise", window: { start: "footDown", end: 1 } },
      { target: "crossAnkleOverKnee", window: { start: "footDown", end: 1 } },
    ],
  });

const HEEL_BOUNCE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "rise", window: { start: "heelDown", end: 1 } },
      { target: "seatedHeelBounce", window: { start: "heelDown", end: 1 } },
    ],
  });
