import type {
  IAutoMovieMotionInfluence,
  IAutoMovieMotionPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_INFLUENCE_RAMP } from "./HUMAN_INFLUENCE_RAMP";

/**
 * Units of binary64 rounding, relative to the latest instant (at least 1 s),
 * by which two ramps read as spans may pass their window. Each span is one
 * subtraction of two instants, so the two together round each instant once
 * more than the window's single subtraction does: a few units in the last
 * place of the magnitude. The bound is relative, as
 * `IAutoMovieNativeCoordinate`'s accepted residual of 32 × `Number.EPSILON` ×
 * max(1, magnitude) is, because no shared time tolerance exists for it.
 */
const SPAN_ROUNDING_UNITS: number = 4;

/**
 * An influence over two instants, its ramps 0.1 of the window each and its
 * peak 1 when absent, refused when the window is empty, the ramps do not fit
 * it or the peak leaves [0, 1].
 *
 * Ramps that meet at an inner instant fill the window exactly, but read as
 * two spans (`AutoMovieMotionHumanPhases.span`) their sum can pass `end -
 * start` by the rounding of the instants. Such ramps are admitted, and the
 * ramps are trimmed to the window so they still fill it exactly.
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
  const rise: number = spec.rise ?? HUMAN_INFLUENCE_RAMP * window;
  const asked: number = spec.fall ?? HUMAN_INFLUENCE_RAMP * window;
  const rounding: number =
    SPAN_ROUNDING_UNITS *
    Number.EPSILON *
    Math.max(1, Math.abs(start), Math.abs(end));
  for (const [axis, ramp, other] of [
    ["rise", rise, asked],
    ["fall", asked, rise],
  ] as const)
    if (ramp < 0 || ramp + other > window + rounding)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value: ramp,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: Math.max(0, window - other),
          unit: "s",
        },
        reason: `the ramps take ${rise} s and ${asked} s of a ${window} s window`,
        fix: "shorten the ramps to fit the window together",
      });
  const kept: number = Math.min(rise, window);
  const fall: number = Math.min(asked, window - kept);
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
  return { start, end, rise: kept, fall, peak };
}
