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
import { findUnproved } from "./findUnproved";
import { instantRange } from "./instantRange";
import { listHolderCuts } from "./listHolderCuts";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { sampleSeen } from "./sampleSeen";

/**
 * The reserve of some bodies, with all that they carry, before they tip over their contacts.
 *
 * When the caller only asks whether the reserve stays at or above a non-positive bound (such as
 * `support >= 0`), sign-only feasibility certificates avoid outlining the full 2D support region
 * while preserving exact negative distances on any violation.
 *
 * A span is read at its ends, in the middle and at the pictures. Where these keep one constant least, a bound on the
 * load over the whole span is asked whether every second does, for contacts that rest. Its answer is `proof`, and
 * everything else stays an answer by `samples`.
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
  const floor: number | null = leastProved(question);
  const shortest: number = staging.staging.tolerance.time / 64;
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
      if (influence !== null) return { type: "open", missing: influence, halve: false };
      const seen: IMeasureRange | IMeasureOpen = enclose(start, end);
      if (seen.type === "open" || floor === null || start >= end || seen.least < floor) return seen;
      // The readings keep the limit, so it is worth to ask whether every second between them does.
      const holders: readonly number[] = listHolderCuts(context, { start, end });
      const open: number | null = findUnproved({ start, end }, holders, shortest, (from, to) =>
        measure.holdsReserve(bodies, from, to, floor, resolution));
      return open === null
        ? { ...seen, by: "proof", least: floor, most: Infinity, samples: null }
        : seen;
    },
    read,
  };
}

/**
 * The least reserve that a proof has to show, or `null` where one limit alone does not decide the question.
 *
 * It lies an eighth of the tolerance under the limit, since a reserve that touches its limit cannot be bounded
 * above it. The search for the worst second already stops within a quarter.
 */
function leastProved(question: IMeasureQuestion | null): number | null {
  if (
    question === null || question.tolerance <= 0 || question.most !== null ||
    question.least === null || question.least.cuts.length !== 0
  )
    return null;
  const cubic: Float64Array = question.least.from(0);
  return cubic[1] === 0 && cubic[2] === 0 && cubic[3] === 0
    ? cubic[0]! - question.tolerance / 8
    : null;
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
