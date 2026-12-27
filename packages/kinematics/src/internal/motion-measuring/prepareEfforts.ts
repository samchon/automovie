import type { AutoMovieCompilerSide } from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import { measureEffort } from "./measureEffort";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareTransfers } from "./prepareTransfers";
import { tieStretches } from "./tieStretches";

/**
 * Prepare to read which share of their strength coordinates of one body need.
 *
 * All that are asked are asked at the same seconds, and the forces on the body do not depend on which one it is.
 * So each second is weighed once from each side and answers all of them, and only the answers are kept.
 *
 * @param body The body whose strengths are asked for.
 * @param asked Coordinates of each question.
 * @param measure Reads what the contacts bear.
 */
export function prepareEfforts(
  context: IMeasureContext,
  body: number,
  asked: readonly (readonly number[])[],
  measure: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(
    context,
  ),
): IEfforts {
  const { rig } = context.staging.bodies[body]!;
  const transfers = prepareTransfers();
  const stretches: ReturnType<typeof tieStretches> = tieStretches(
    context,
    body,
  );
  const known: Readonly<Record<AutoMovieCompilerSide, Map<number | "-0", readonly (IMeasureRange | IMeasureOpen)[]>>> = {
    left: new Map(),
    right: new Map(),
  };
  return {
    cuts: stretches.slice(1).map((one) => one.interval.start),
    read: (question, second, side) => {
      const key = Object.is(second, -0) ? "-0" : second;
      let answers: readonly (IMeasureRange | IMeasureOpen)[] | undefined = known[side].get(
        key,
      );
      if (answers === undefined) {
        const found: ReturnType<typeof measureEffort> = measureEffort(
          context,
          body,
          stretches.find((one) => holdsAt(one.interval, second, side))?.rig ?? rig,
          second,
          side,
          measure,
          transfers,
        );
        answers = asked.map((coordinates) => (typeof found === "function" ? found(coordinates) : found));
        known[side].set(key, answers);
      }
      return answers[question]!;
    },
  };
}

/** The efforts of one body. */
interface IEfforts {
  /** Seconds at which a tie of its rig engages, lets go or turns back. */
  readonly cuts: readonly number[];

  /** Answers a question, by its place among those that are asked. */
  readonly read: (
    question: number,
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureRange | IMeasureOpen;
}
