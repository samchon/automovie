import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGesture } from "../../authoring/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A full turn on the spot in pivot steps, one a beat (`IDanceTurn`).
 *
 * The `side` foot, else the dominant one, keeps its ball on the floor and
 * turns in place while the other foot steps around it, landing on each beat
 * a `count`th of a turn further (`AutoMovieMotionHumanStep.shuffle` with a
 * pivot): a paddle turn, turning toward the pivot's side. The beat is
 * `60 / bpm` seconds, 120 bpm when absent, and the act settles one beat on
 * both feet before cuts open, as the stepping figures do.
 *
 * `underarmTurn` turns under the raised `side` hand: the hand rises as the
 * `raiseHand` gesture's stroke (`AutoMovieMotionHumanGesture.prepareStroke`),
 * the pivot steps fill its held stroke, and the hand comes down on its
 * retraction.
 *
 * @param context The standing entry and the turn.
 * @returns The prepared turn, with `step<k>` at each landing.
 * @throws {AutoMovieMotionHumanRefusal} `base` for a nonstanding or unplanted
 *   entry; `parameter` on `count` for fewer than three steps or a fractional
 *   count, and on `bpm` for a nonpositive tempo; and as the step and the
 *   gesture refuse.
 */
export function prepareDanceTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDanceTurn>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  const { kind, count, bpm = 120 }: AutoMovieMotionHumanWorkout.IDanceTurn =
    context.params;
  // A pivot step of half a turn or more has no side to swing around, so a
  // full turn takes at least three of them.
  if (!Number.isInteger(count) || count < 3)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: count,
      reason: "a full turn steps around the pivot in at least three whole steps, each under half a turn",
      fix: "give a whole number of beats of at least 3",
    });
  if (!(bpm > 0) || !Number.isFinite(bpm))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "bpm",
      value: bpm,
      reason: "the beat is 60 / bpm seconds, so the tempo must be positive",
      fix: "give a positive number of beats per minute",
    });
  const pivot: AutoMovieHumanSide = AutoMovieMotionHumanDominance.foot(
    context,
    context.params.side,
  );
  const first: AutoMovieHumanSide = pivot === "left" ? "right" : "left";
  const beat: number = 60 / bpm;
  // A turn is positive toward the performer's left about +Y, so turning
  // toward the right pivot is negative.
  const turn: number = (pivot === "right" ? -360 : 360) / count;
  if (kind === "spin") {
    const phases: IAutoMovieMotionHumanPhases<SpinInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "pivot", length: beat, fixed: true },
          { name: "turning", length: (count - 1) * beat, fixed: true },
          { name: "turned", length: beat, still: true, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanStep.shuffle<SpinInstant>(context, {
        phases,
        travel: STILL,
        first,
        start: "pivot",
        end: "turning",
        count,
        turn,
        pivot,
      }),
      parts: [],
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: { start: "turned", end: 1 }, blend: "smooth" }],
      }),
    });
  }
  // The hand stays raised for the whole turn: the gesture's hold is the
  // turn's beats, which the pivot steps fill from the stroke's end.
  const stroke: IAutoMovieMotionHumanGesture.IPreparedStroke =
    AutoMovieMotionHumanGesture.prepareStroke(context, {
      kind: "raiseHand",
      hand: pivot,
      hold: count * beat,
    });
  const natural: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant> =
    stroke.phases;
  function span(
    from: IAutoMovieMotionHumanGesture.Instant,
    to: IAutoMovieMotionHumanGesture.Instant,
  ): number {
    return natural.time(to) - natural.time(from);
  }
  const phases: IAutoMovieMotionHumanPhases<UnderarmInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: span("prepare", "strokeStart"), fixed: true },
        { name: "strokeStart", length: span("strokeStart", "strokeEnd"), fixed: true },
        { name: "strokeEnd", length: beat, fixed: true },
        { name: "turning", length: (count - 1) * beat, fixed: true },
        { name: "retract", length: span("retract", "end"), fixed: true },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanStep.shuffle<UnderarmInstant>(context, {
      phases,
      travel: STILL,
      first,
      start: "strokeEnd",
      end: "turning",
      count,
      turn,
      pivot,
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    // The bound stroke publishes the phase events, which `prepare` would
    // otherwise list a second time.
    phases: { ...phases, events: () => [] },
    base,
    parts: [stroke.bind(phases).part],
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: { start: "retract", end: 1 }, blend: "smooth" }],
    }),
  });
}

/** The spin's instants. */
type SpinInstant = "start" | "pivot" | "turning" | "turned" | "end";

/** The underarm turn's instants: the gesture's, with the turn's first landing. */
type UnderarmInstant = IAutoMovieMotionHumanGesture.Instant | "turning";

/** A turn on the spot carries the stance nowhere. */
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
