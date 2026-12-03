import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionLinearSpeedBound,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { MotionKeyFraction } from "../../math/internal/MotionKeyFraction";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import type { AutoMovieEngineMotionBound } from "../AutoMovieEngineMotionBound";

interface ISpan {
  readonly start: MotionKeyFraction.IMotionKeyFraction;
  readonly speed: MotionKeyFraction.IMotionKeyFraction;
  readonly prefix: MotionKeyFraction.IMotionKeyFraction;
  readonly endPrefix: MotionKeyFraction.IMotionKeyFraction;
}

/** Prepares the exact integral of contiguous material speed bounds. */
export function prepareMotionTravel(
  bounds: readonly IAutoMovieMotionLinearSpeedBound[],
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionBound.IPrepared>
  | IAutoMovieEngineRefusal<"coverage"> {
  const admitted = prepareMotionTravel.admitMotionSpeedSpans(bounds);
  if (!admitted.success) return admitted;
  const { start, end }: IAutoMovieMotionInterval = admitted.value;
  let prefix: MotionKeyFraction.IMotionKeyFraction = MotionKeyFraction.zero;
  const spans: ISpan[] = [];
  const ends: number[] = [];
  const speeds: number[] = [];
  for (const bound of bounds) {
    const spanStart: MotionKeyFraction.IMotionKeyFraction = MotionKeyFraction.from(
      bound.start,
    );
    const speed: MotionKeyFraction.IMotionKeyFraction = MotionKeyFraction.from(
      bound.speed,
    );
    const endPrefix: MotionKeyFraction.IMotionKeyFraction = MotionKeyFraction.add(
      prefix,
      MotionKeyFraction.multiply(
        speed,
        MotionKeyFraction.subtract(MotionKeyFraction.from(bound.end), spanStart),
      ),
    );
    spans.push({ start: spanStart, speed, prefix, endPrefix });
    speeds.push(bound.speed);
    ends.push(bound.end);
    prefix = endPrefix;
  }
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      ends.length,
      (i: number): number => ends[i]!,
    );
  const firstEnd: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      ends.length,
      (i: number): number => ends[i]!,
    );

  function integral(t: number): MotionKeyFraction.IMotionKeyFraction {
    if (t === end) return prefix;
    const span: ISpan = spans[after(t)]!;
    return MotionKeyFraction.add(
      span.prefix,
      MotionKeyFraction.multiply(
        span.speed,
        MotionKeyFraction.subtract(MotionKeyFraction.from(t), span.start),
      ),
    );
  }

  function prepareWindow(
    interval: IAutoMovieMotionInterval,
  ):
    | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionBound.IWindow>
    | IAutoMovieEngineRefusal<"coverage"> {
    const { start: from, end: to }: IAutoMovieMotionInterval = interval;
    if (from < start || from > end) return refuse("interval.start", from);
    if (to < from || to > end) return refuse("interval.end", to);
    const first: number = Math.min(after(from), spans.length - 1);
    const last: number = from === to ? first : firstEnd(to);
    const origin: MotionKeyFraction.IMotionKeyFraction = integral(from);
    const limit: MotionKeyFraction.IMotionKeyFraction = from === to
      ? origin
      : integral(to);
    let speed: number = 0;
    for (let i: number = first; i <= last; ++i)
      speed = Math.max(speed, speeds[i]!);

    function travel(a: number, b: number): number | undefined {
      if (a < from || b < a || b > to) return undefined;
      if (a === b) return 0;
      return MotionKeyFraction.round(
        MotionKeyFraction.subtract(
          b === to ? limit : integral(b),
          a === from ? origin : integral(a),
        ),
        1,
      );
    }

    // FCL's distance / motion-bound step, inverted across the prepared spans.
    // Use exact prefixes so cancellation cannot skip an equality at a knot.
    function advance(t: number, gap: number): number | undefined {
      if (t < from || t > to) return undefined;
      if (gap <= 0) return t;
      if (gap === Infinity) return Infinity;
      const target: MotionKeyFraction.IMotionKeyFraction = MotionKeyFraction.add(
        t === from ? origin : integral(t),
        MotionKeyFraction.from(gap),
      );
      if (MotionKeyFraction.compare(target, limit) > 0) return Infinity;
      let low: number = after(t);
      let high: number = last;
      while (low < high) {
        const middle: number = low + Math.floor((high - low) / 2);
        if (MotionKeyFraction.compare(spans[middle]!.endPrefix, target) < 0)
          low = middle + 1;
        else high = middle;
      }
      const span: ISpan = spans[low]!;
      const candidate: number = MotionKeyFraction.round(
        MotionKeyFraction.add(
          span.start,
          MotionKeyFraction.divide(
            MotionKeyFraction.subtract(target, span.prefix),
            span.speed,
          ),
        ),
        -1,
      );
      return candidate > t ? candidate : undefined;
    }

    return {
      success: true,
      value: { interval: { start: from, end: to }, speed, travel, advance },
    };
  }

  return { success: true, value: { interval: { start, end }, prepareWindow } };
}

export namespace prepareMotionTravel {
  /** Admits adjacent speed spans and locates the resulting closed coverage. */
  export function admitMotionSpeedSpans(
    bounds: readonly IAutoMovieMotionLinearSpeedBound[],
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionInterval>
    | IAutoMovieEngineRefusal<"coverage"> {
    if (bounds.length === 0) return refuse("bounds.length", 0);
    const start: number = bounds[0]!.start;
    let end: number = start;
    for (const [i, bound] of bounds.entries()) {
      if (bound.start < 0 || bound.start !== end)
        return refuse(`bounds[${i}].start`, bound.start);
      if (bound.end <= bound.start || bound.end === Infinity)
        return refuse(`bounds[${i}].end`, bound.end);
      if (bound.speed < 0 || bound.speed === Infinity)
        return refuse(`bounds[${i}].speed`, bound.speed);
      end = bound.end;
    }
    return { success: true, value: { start, end } };
  }
}

function refuse(
  axis: string,
  value: number,
): IAutoMovieEngineRefusal<"coverage"> {
  return {
    success: false,
    type: "coverage",
    axis,
    value,
    feasible: null,
    fix: "Supply finite nonnegative speed bounds on adjacent spans covering the window.",
  };
}
