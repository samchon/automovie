import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { MotionKeyFraction as F } from "../../math/internal/MotionKeyFraction";
import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";

/** Prepare one clock for all channels and snapshot the key seconds. */
export function prepareMotionKeyClock(
  input: readonly number[],
  axis: (index: number) => string,
  lengthAxis: string,
  used: boolean,
):
  | IAutoMovieMotionPreparationSuccess<prepareMotionKeyClock.IMotionKeyClock>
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
  const exact: F.IMotionKeyFraction[] = used && end > 0
    ? times.map(F.from)
    : [];
  const spans: F.IMotionKeyFraction[] = exact
    .slice(1)
    .map(
      (second: F.IMotionKeyFraction, i: number): F.IMotionKeyFraction => F.subtract(second, exact[i]!),
    );
  const shares: ((t: number) => number)[] = spans.map(
    (span: F.IMotionKeyFraction, index: number): ((t: number) => number) => {
      const start: number = times[index]!;
      // The binary64 subtraction rounds the same exact difference. The
      // widened span still comes from the rational where subtraction may overflow.
      const step: number = times[index + 1]! - start;
      if (step > 2 ** 1022) {
        const scale: number = 1 / 8;
        const reciprocal: number = 1 / F.round(F.scale(span, 1n, 8n));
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

  function locate(t: number): prepareMotionKeyClock.IMotionKeyLocation {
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

export namespace prepareMotionKeyClock {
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
    | prepareMotionKeyClock.IMotionKeyHold
    | prepareMotionKeyClock.IMotionKeyBoundary
    | prepareMotionKeyClock.IMotionKeyInterior;

  export interface IMotionKeyClock {
    readonly times: readonly number[];
    readonly spans: readonly F.IMotionKeyFraction[];
    locate(t: number): prepareMotionKeyClock.IMotionKeyLocation;
  }

  export interface IMotionKeyMeasure<Value, Rate> {
    value(at: prepareMotionKeyClock.IMotionKeyLocation): Value;
    rate(at: prepareMotionKeyClock.IMotionKeyLocation, incoming: boolean): Rate;
  }

  /** Bind the standalone reader methods to the same clock used for batch reads. */
  export function bindMotionKeyMeasure<Value, Rate>(
    clock: prepareMotionKeyClock.IMotionKeyClock,
    measure: prepareMotionKeyClock.IMotionKeyMeasure<Value, Rate>,
  ): {
    at(t: number): Value;
    rate(t: number): Rate;
    rateBefore(t: number): Rate;
    sample(t: number): { readonly value: Value; readonly rate: Rate };
  } {
    const { locate }: prepareMotionKeyClock.IMotionKeyClock = clock;
    return {
      at: (t: number): Value => measure.value(locate(t)),
      rate: (t: number): Rate => measure.rate(locate(t), false),
      rateBefore: (t: number): Rate => measure.rate(locate(t), true),
      sample: (t: number): { readonly value: Value; readonly rate: Rate } => {
        const at: prepareMotionKeyClock.IMotionKeyLocation = locate(t);
        return { value: measure.value(at), rate: measure.rate(at, false) };
      },
    };
  }
}
