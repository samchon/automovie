import type {
  IAutoMovieMotionInfluence,
  IAutoMovieMotionPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_INFLUENCE_RAMP } from "./HUMAN_INFLUENCE_RAMP";

/**
 * An influence over two instants, its ramps 0.1 of the window each and its
 * peak 1 when absent, refused when the window is empty, the ramps do not fit
 * it or the peak leaves [0, 1].
 *
 * The fall takes the window's tail, and the rise fits in the rest, `end -
 * start - fall` as computed here. Ramps that meet at an inner instant fill
 * the window exactly when the rise is given as that rest,
 * `AutoMovieMotionHumanPhases.span(phases, start, end) - fall`: the span reads
 * the same instants, so the subtraction is the one made here. Two spans read
 * separately pass the window by the rounding of their instants, a few ulps;
 * that rounding is admitted and the ramp pinned to its room, while a
 * material excess is refused.
 */
export function prepareHumanTimedInfluence<Instant extends string>(
  at: (instant: Instant) => number,
  spec: IAutoMovieMotionPhases.IInfluence<Instant>,
): IAutoMovieMotionInfluence {
  const start: number = at(spec.start);
  const end: number = at(spec.end);
  const window: number = end - start;
  if (window <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: spec.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `"${spec.end}" falls at ${end} s, not after "${spec.start}" at ${start} s`,
      fix: "close the window at an instant after the one that opens it",
    });
  let rise: number = spec.rise ?? HUMAN_INFLUENCE_RAMP * window;
  let fall: number = spec.fall ?? HUMAN_INFLUENCE_RAMP * window;
  // A rise given as the window's rest (`span - fall`) rounds a few ulps past
  // the `window - fall` computed here when the span's instants are read
  // apart; admit no more than that rounding and pin the ramp to its room,
  // so the ramps still fill the window exactly.
  const slack: number = 8 * Number.EPSILON * Math.max(1, window);
  for (const [axis, ramp, room] of [
    ["fall", fall, window],
    ["rise", rise, window - fall],
  ] as const) {
    if (ramp > room && ramp - room <= slack) {
      if (axis === "fall") fall = room;
      else rise = room;
      continue;
    }
    if (ramp < 0 || ramp > room)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value: ramp,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: Math.max(0, room),
          unit: "s",
        },
        reason: `the ramps take ${rise} s and ${fall} s of a ${window} s window`,
        fix: "shorten the ramps to fit the window together",
      });
  }
  const peak: number = spec.peak ?? 1;
  if (peak < 0 || peak > 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "peak",
      value: peak,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: `a weight of ${peak} leaves [0, 1]`,
      fix: "give a peak weight from 0 to 1",
    });
  return { start, end, rise, fall, peak };
}
