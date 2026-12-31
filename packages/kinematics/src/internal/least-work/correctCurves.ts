import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";
import { chainCurves } from "./chainCurves";
import { correctCurve } from "./correctCurve";
import { locateCut } from "./locateCut";

/** Merge disjoint corrections of one number, copying each untouched gap once. */
export function correctCurves(
  curve: IAutoMovieStagedCurve,
  corrections: readonly { curve: IAutoMovieStagedCurve; interval: IAutoMovieMotionInterval }[],
): IAutoMovieStagedCurve {
  const serial = (): IAutoMovieStagedCurve => corrections.reduce(
    (sum, one) => correctCurve(sum, one.curve, one.interval),
    curve,
  );
  const { times, width, kind } = curve;
  if (corrections.length < 2 || curve.repeats !== undefined || times.length < 2)
    return serial();
  const order = corrections.map((one, priority) => ({ ...one, priority }))
    .sort((a, b) => a.interval.start - b.interval.start);
  const stride = 4 * width;
  const parts: IAutoMovieStagedCurve[] = [];
  // The closest earlier cut made before this one supplies the restarted cubic.
  // Keeping that order of restarts preserves the low bits even for shuffled edits.
  const cuts: { priority: number; tail: IAutoMovieStagedCurve | undefined }[] = [];
  let cursor = times[0]!;
  for (const [index, { interval, curve: added, priority }] of order.entries()) {
    const { start, end } = interval;
    const left = locateCut(times, start, "floor");
    const right = locateCut(times, end, "ceil");
    // Snapped borders and repeated curves can change which knots exist after a cut.
    if (added.repeats !== undefined || start < cursor || end > times.at(-1)! ||
        isOneSecond(start, end) || near(cursor, start) ||
        near(times[left]!, start) || near(times[left + 1]!, start) ||
        near(times[right - 1]!, end) || near(times[right]!, end))
      return serial();
    gap(start);
    while (cuts.length && cuts.at(-1)!.priority > priority) cuts.pop();
    const previous = cuts.at(-1)?.tail;
    const base = block(curve, left, right);
    const next = order[index + 1];
    const join = next !== undefined && next.priority < priority && next.interval.start === end;
    const restart = previous !== undefined && previous.times[0]! > times[left]!;
    const knots = restart || join ? base.times.slice() : base.times;
    const rows = restart ? base.coefficients.slice() : base.coefficients;
    if (restart) {
      knots[0] = previous.times[0]!;
      rows.set(previous.coefficients);
    }
    if (join) knots[knots.length - 1] = end;
    const changed = correctCurve({ ...base, times: knots, coefficients: rows }, added, interval);
    const last = changed.times.length - 1;
    if (changed.times[last]! < end) return serial();
    const split = changed.times[last]! > end;
    parts.push(block(changed, changed.times[0] === start ? 0 : 1, split ? last - 1 : last));
    cuts.push({ priority, tail: split ? block(changed, last - 1, last) : undefined });
    cursor = end;
  }
  gap(times.at(-1)!);
  return chainCurves(parts);

  function gap(end: number): void {
    const tail = cuts.at(-1)?.tail;
    if (tail !== undefined && cursor < end) {
      const stop = Math.min(end, tail.times[1]!);
      parts.push({ ...tail, times: Float64Array.of(cursor, stop) });
      cursor = stop;
    }
    if (cursor >= end) return;
    const raw = block(curve, locateCut(times, cursor, "floor"), locateCut(times, end, "ceil"));
    if (raw.times[raw.times.length - 1] === end) {
      parts.push(raw);
    } else {
      const knots = raw.times.slice();
      knots[knots.length - 1] = end;
      parts.push({ ...raw, times: knots });
    }
  }

  function block(source: IAutoMovieStagedCurve, first: number, last: number): IAutoMovieStagedCurve {
    return {
      kind, width,
      times: source.times.subarray(first, last + 1),
      ...(last === source.times.length - 1 && source.terminal && { terminal: source.terminal }),
      coefficients: source.coefficients.subarray(stride * first, stride * last),
    };
  }

  function near(a: number, b: number): boolean {
    return a !== b && isOneSecond(a, b);
  }
}
