import type { IMotionKeyClock } from "./IMotionKeyClock";
import type { IMotionKeyLocation } from "./IMotionKeyLocation";
import type { IMotionKeyMeasure } from "./IMotionKeyMeasure";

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
