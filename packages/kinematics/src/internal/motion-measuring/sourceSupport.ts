import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPhase,
} from "@automovie/interface";

import { listMovementKnots } from "../mass-movement/listMovementKnots";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { actingInfluence } from "./actingInfluence";
import { carriedGroup } from "./carriedGroup";
import { cutBodies } from "./cutBodies";
import { instantRange } from "./instantRange";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { sampleSeen } from "./sampleSeen";

/**
 * The reserve of some bodies, with all that they carry, before they tip over their contacts.
 *
 * When the caller only asks whether the reserve stays at or above a non-positive bound (such as
 * `support >= 0`), sign-only feasibility certificates avoid outlining the full 2D support region
 * while preserving exact negative distances on any violation.
 *
 * @param resolution Metres to which the reserve is found.
 * @param question Bounds asked of this measure, or `null` when exact reserves are read directly.
 */
export function sourceSupport(
  context: IMeasureContext,
  bodies: Int32Array,
  interval: IAutoMovieMotionInterval,
  resolution: number,
  question: IMeasureQuestion | null = null,
): IMeasureSource {
  const { pieces, schedule, staging } = context;
  const exact: boolean = !isSignOnlySupport(question);
  const measure = prepareBearingMeasure(context);
  const groupAt = (second: number, side: AutoMovieCompilerSide): Int32Array =>
    carriedGroup(context, bodies, second, side);
  const { enclose, read } = sampleSeen((second, side) => {
    const found: number | IMeasureOpen = measure.reserve(
      bodies,
      second,
      side,
      resolution,
      exact,
    );
    return typeof found === "number" ? instantRange(found) : found;
  });
  const inside = (
    { interval: { start, end } }: IAutoMovieResolvedPhase,
  ): boolean => start < interval.end && end > interval.start;
  const cuts = (): readonly number[] =>
    schedule.phases.filter(inside).flatMap(({ interval: phase }) =>
      listMovementKnots(
        staging,
        pieces,
        groupAt(phase.start + (phase.end - phase.start) / 2, "right"),
        [],
        phase,
      ),
    );
  return {
    unit: "m",
    cuts: interval.start < interval.end ? [
      ...cuts(),
      ...(context.influences.length || context.motion.relations.some(({ lead }) => lead >= 0)
        ? cutBodies(context.motion, bodies, interval, context.influences) : []),
    ] : [],
    enclose: (start, end): IMeasureRange | IMeasureOpen => {
      const influence: string | null = actingInfluence(
        context,
        groupAt(start, "right"),
        { start, end },
        "right",
      );
      return influence === null
        ? enclose(start, end)
        : { type: "open", missing: influence, halve: false };
    },
    read,
  };
}

/** Whether the question only distinguishes nonnegative reserves from exact negative misses. */
function isSignOnlySupport(question: IMeasureQuestion | null): boolean {
  if (
    question === null ||
    question.tolerance <= 0 ||
    question.most !== null ||
    question.least === null ||
    question.least.cuts.length !== 0
  )
    return false;
  const cubic: Float64Array = question.least.from(0);
  return cubic[0]! <= 0 && cubic[1] === 0 && cubic[2] === 0 && cubic[3] === 0;
}
