import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { type IMotionKeyFraction, toMotionKeyFraction, subtractMotionKeyFractions, roundMotionKeyFraction, scaleMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

/** Prepare one clock for all channels and snapshot the key seconds. */
export function prepareMotionKeyClock(
  input: readonly number[],
  axis: (index: number) => string,
  lengthAxis: string,
  used: boolean,
):
  | IAutoMovieMotionPreparationSuccess<IMotionKeyClock>
  | IAutoMovieEngineRefusal<"times" | "domain"> {
  if (input.length === 0)
    return {
      success: false,
      type: "times",
      axis: lengthAxis,
      value: 0,
      feasible: null,
      fix: "Add at least one key second.",
    };
  const times: readonly number[] = Object.freeze([...input]);
  for (let key: number = 0; key < times.length; ++key) {
    const second: number = times[key]!;
    if (key > 0 && second <= times[key - 1]!)
      return {
        success: false,
        type: "times",
        axis: axis(key),
        value: second,
        feasible: null,
        fix: "Move this key after the preceding key or merge the keys.",
      };
    if (!Number.isFinite(second))
      return {
        success: false,
        type: "domain",
        axis: axis(key),
        value: second,
        feasible: null,
        fix: "Use a finite key second.",
      };
  }
  const end: number = times.length - 1;
  const exact: IMotionKeyFraction[] = used && end > 0
    ? times.map(toMotionKeyFraction)
    : [];
  const spans: IMotionKeyFraction[] = exact
    .slice(1)
    .map(
      (second: IMotionKeyFraction, i: number): IMotionKeyFraction => subtractMotionKeyFractions(second, exact[i]!),
    );
  const shares: ((t: number) => number)[] = spans.map(
    (span: IMotionKeyFraction, index: number): ((t: number) => number) => {
      const start: number = times[index]!;
      // The binary64 subtraction rounds the same exact difference. The
      // widened span still comes from the rational where subtraction may overflow.
      const step: number = times[index + 1]! - start;
      if (step > 2 ** 1022) {
        const scale: number = 1 / 8;
        const reciprocal: number = 1 / roundMotionKeyFraction(scaleMotionKeyFraction(span, 1n, 8n));
        const origin: number = start * scale;
        return (t: number): number => (t * scale - origin) * reciprocal;
      }
      if (step < 2 ** -1022) {
        const scale: number = 2 ** 512;
        const reciprocal: number = 1 / (step * scale);
        return (t: number): number => (t - start) * scale * reciprocal;
      }
      const reciprocal: number = 1 / step;
      return (t: number): number => (t - start) * reciprocal;
    },
  );
  const segmentOf: ((t: number) => number) | undefined =
    used && end > 0
      ? AutoMovieEngineKeyframeSearch.prepareSegment(
          times.length,
          (i: number): number => times[i]!,
          "next",
        )
      : undefined;

  function locate(t: number): IMotionKeyLocation {
    if (t < times[0]! || end === 0) return { type: "hold", key: 0 };
    if (t > times[end]!) return { type: "hold", key: end };
    if (t === times[end]!) return { type: "key", key: end };
    const segment: number = segmentOf!(t);
    if (t === times[segment]!) return { type: "key", key: segment };
    let share: number | undefined;
    return {
      type: "inside",
      segment,
      get share(): number {
        return (share ??= Math.min(1, shares[segment]!(t)));
      },
    };
  }

  return { success: true, value: { times, spans, locate } };
}

export interface IMotionKeyHold {
  readonly type: "hold";
  readonly key: number;
}

export interface IMotionKeyBoundary {
  readonly type: "key";
  readonly key: number;
}

export interface IMotionKeyInterior {
  readonly type: "inside";
  readonly segment: number;
  readonly share: number;
}

export type IMotionKeyLocation =
  | IMotionKeyHold
  | IMotionKeyBoundary
  | IMotionKeyInterior;

export interface IMotionKeyClock {
  readonly times: readonly number[];
  readonly spans: readonly IMotionKeyFraction[];
  locate(t: number): IMotionKeyLocation;
}

export interface IMotionKeyMeasure<Value, Rate> {
  value(at: IMotionKeyLocation): Value;
  rate(at: IMotionKeyLocation, incoming: boolean): Rate;
}

/** Bind the standalone reader methods to the same clock used for batch reads. */
export function bindMotionKeyMeasure<Value, Rate>(
  clock: IMotionKeyClock,
  measure: IMotionKeyMeasure<Value, Rate>,
): {
  at(t: number): Value;
  rate(t: number): Rate;
  rateBefore(t: number): Rate;
  sample(t: number): { readonly value: Value; readonly rate: Rate };
} {
  const { locate }: IMotionKeyClock = clock;
  return {
    at: (t: number): Value => measure.value(locate(t)),
    rate: (t: number): Rate => measure.rate(locate(t), false),
    rateBefore: (t: number): Rate => measure.rate(locate(t), true),
    sample: (t: number): { readonly value: Value; readonly rate: Rate } => {
      const at: IMotionKeyLocation = locate(t);
      return { value: measure.value(at), rate: measure.rate(at, false) };
    },
  };
}
