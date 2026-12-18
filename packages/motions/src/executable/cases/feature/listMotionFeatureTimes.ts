import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";

/**
 * The film seconds a span is judged at: its instants, or the 24 Hz grid of an
 * interval with both its ends.
 *
 * The rate is the one the audit reads every film with
 * (`AutoMovieMotionHumanVerdicts.read`).
 *
 * @param film The played film.
 * @param span The span.
 * @returns The seconds in order, or a sentence that says why there are none.
 */
export function listMotionFeatureTimes(
  film: Parameters<typeof readMotionFeatureInstant>[0] &
    Pick<IAutoMovieMotionHumanPerformance.IView, "end">,
  span: IMotionFeatureCase.Span,
): readonly number[] | string {
  if (span.type === "at") {
    const times: number[] = [];
    for (const instant of span.instants) {
      const time: number | string = readMotionFeatureInstant(film, instant);
      if (typeof time === "string") return time;
      times.push(time);
    }
    return times.length === 0 ? "the promise names no instant" : times;
  }
  const from: number | string = readMotionFeatureInstant(film, span.from);
  if (typeof from === "string") return from;
  const to: number | string = readMotionFeatureInstant(film, span.to);
  if (typeof to === "string") return to;
  if (to < from)
    return `the interval ends at ${to.toFixed(3)} s, before it starts at ${from.toFixed(3)} s`;
  const times: number[] = [];
  for (let i: number = 0; from + i / RATE < to; ++i) times.push(from + i / RATE);
  times.push(to);
  return times;
}

/** Readings a second. */
const RATE: number = 24;
