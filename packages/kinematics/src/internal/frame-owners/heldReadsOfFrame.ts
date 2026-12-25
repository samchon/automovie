import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { bodiesOfFrame } from "./bodiesOfFrame";

/**
 * Bodies and snapshot seconds read by `held` sub-frames frozen at or before `at`.
 */
export function heldReadsOfFrame(
  frame: IAutoMovieResolvedFrame,
  seconds: Float64Array,
  at: number,
): readonly { readonly body: number; readonly second: number }[] {
  if (frame.type !== "derived") return [];
  if (frame.rule.type === "held") {
    const second: number = seconds[frame.moment]!;
    if (second <= at)
      return [...new Set(frame.of.flatMap(bodiesOfFrame))].map((body) => ({
        body,
        second,
      }));
  }
  return frame.of.flatMap((inner) => heldReadsOfFrame(inner, seconds, at));
}
