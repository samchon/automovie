import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

/** Actions for a performer borne by a moving prop. */
export namespace AutoMovieMotionHumanMovingSupport {
  /** A quiet standing ride on one level deck. */
  export interface IRide {
    /** Scene subject of the prop already bearing both soles. */
    carrier: string;

    /** Ride duration in seconds, fixed and greater than zero. */
    duration: number;

    /** Stance sway in metres RMS. Omit for the standing command's skill-scaled sway. */
    sway?: number;
  }

  /** Standing transfer with one planned destination per foot. */
  export interface ITransfer extends Pick<
    IAutoMovieMotionHumanStep.IBoard,
    "onto" | "lead" | "hands"
  > {
    /** Seconds from the first lift to the leading foot's landing. */
    approach: number;

    /** Seconds from lead landing to trailing landing. */
    transfer: number;

    /** Positive seconds on the destination before the action ends. */
    settle: number;
  }

  /**
   * Step onto or off a moving deck while remaining upright.
   *
   * Stage the landing of each foot in its own support frame. Both feet
   * enter planted. The leading foot lands at `lead`, then the other lands
   * at the decisive `boarded`. The feet keep their destination plants
   * over `settle`. On one shared carrier, a cut to a standing ride opens
   * after the transfer if both hands are free.
   *
   * @param context The entered stance, destinations and phase lengths.
   * @returns The moving-support steps, live plants and optional rail grips.
   * @throws {AutoMovieMotionHumanRefusal} For disordered landing times, a
   *   nonpositive settle, unsupported entry, unreachable landing or rail grip.
   * @mechanics delegated
   */
  export function supportTransfer(
    context: IAutoMovieMotionHumanActionContext<ITransfer>,
  ): IAutoMovieMotionHumanPrepared {
    const { approach, transfer, settle, ...destinations }: ITransfer =
      context.params;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: approach, fixed: true, event: false },
        { name: "lead", length: transfer, fixed: true, event: false },
        {
          name: "boarded",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "settle",
            settle,
            0,
            "s",
          ),
          fixed: true,
          event: false,
        },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanStep.board(context, {
        ...destinations,
        phases,
        start: "lift",
        time: "lead",
        end: "boarded",
      });
    const landed: readonly IAutoMovieMotionHumanPreparedContact[] =
      base.contacts.filter(({ kind, end }) => kind === "plant" && end === 1);
    const left: IAutoMovieMotionHumanPreparedContact["support"] | undefined =
      landed.find(({ part }) => part === "leftFoot")?.support;
    const right: IAutoMovieMotionHumanPreparedContact["support"] | undefined =
      landed.find(({ part }) => part === "rightFoot")?.support;
    const riding: boolean =
      left?.kind === "prop" &&
      right?.kind === "prop" &&
      left.subject === right.subject &&
      context.entry.holds.left === undefined &&
      context.entry.holds.right === undefined;
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [],
      decisive: "boarded",
      family: "supportTransfer",
      interrupts: riding ? TRANSFER_CUTS : {},
    });
  }

  /**
   * Ride a moving deck while standing on both feet.
   *
   * Enter with both soles already flat on the same deck and both hands free.
   * The stand keeps the feet in the deck's frame and settles the pelvis over them.
   * Stage a single rigid deck with its surface level at entry.
   *
   * `riding` marks entry on the carrier. `rideEnd` marks the authored end,
   * where a continuation under `rideMovingSupport` keeps the stance plant.
   * Skill and seed affect the shared standing sway and leave the cues fixed.
   *
   * @param context The standing occurrence and the carrier's scene subject.
   * @returns The timed stance, both carrier plants and the continuation cut.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` or `carrier` for
   *   an entry without both feet planted on the named prop. `parameter` on
   *   `duration` at zero or below, or on `sway` below zero. `affordance` on
   *   `hands` when a hand enters holding or bearing on something.
   * @see AutoMovieMotionHumanBase.stand
   * @mechanics delegated
   */
  export function ride(
    context: IAutoMovieMotionHumanActionContext<IRide>,
  ): IAutoMovieMotionHumanPrepared {
    const { carrier, duration, sway }: IRide = context.params;
    AutoMovieMotionHumanEntry.base(context, ["standing"]);
    AutoMovieMotionHumanEntry.planted(context);
    const left: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, "leftFoot");
    const right: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, "rightFoot");
    if (
      left?.support.kind !== "prop" ||
      right?.support.kind !== "prop" ||
      left.kind !== "plant" ||
      right.kind !== "plant" ||
      left.support.subject !== carrier ||
      right.support.subject !== carrier
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "carrier",
        value: carrier,
        reason: "both feet must enter planted on the named carrier",
        fix: "stage both feet on that carrier before the ride",
      });
    AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "hands" });
    AutoMovieMotionHumanEntry.free(context, { side: "right", axis: "hands" });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "riding" | "rideEnd" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "riding",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "duration",
            duration,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
      names: { end: "rideEnd" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.stand(context, {
        phases,
        on: carrier,
        ...(sway === undefined ? {} : { sway }),
      }),
      parts: [],
      decisive: "riding",
      family: "rideMovingSupport",
      interrupts: INTERRUPTS,
    });
  }
}

const TRANSFER_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "rideMovingSupport",
        window: { start: "boarded", end: 1 },
        keep: ["stanceFoot"],
      },
    ],
  });

/** Continue the same support at the authored endpoint. */
const INTERRUPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "rideMovingSupport",
        window: { start: "rideEnd", end: 1 },
        keep: ["stanceFoot"],
      },
    ],
  });
