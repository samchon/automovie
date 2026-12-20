import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhasesBeat,
} from "@automovie/interface";

import type { IPhaseInputs } from "./IPhaseInputs";

/** Return a pinned action second, including the closing beat. */
export function beatTime(
  { source, index, count, lead = 0, closing }: Context.IData<IAutoMovieMotionHumanPhasesBeat>,
  inputs: IPhaseInputs,
): number | null {
  if (!Number.isSafeInteger(count) || !Number.isSafeInteger(index) || count < 1 ||
      index < 0 || index > count || lead < 0 || lead > 1) return null;
  let beat: number;
  let previous: number;
  if (source.type === "tempo") {
    if (!(source.bpm > 0)) return null;
    const period: number = 60 / source.bpm;
    const offset: number = source.offset === "interval" ? period : source.offset ?? 0;
    beat = offset + index * period;
    previous = index ? offset + (index - 1) * period : 0;
  } else {
    const times: readonly number[] | null | undefined = inputs.beats?.(source.entity, source.event ?? "beat");
    if (!times || times.length < count) return null;
    for (let i: number = 1; i < count; i++)
      if (!(times[i]! > times[i - 1]!)) return null;
    const first: number = times[0]! - inputs.start;
    const last: number = times[count - 1]! - inputs.start;
    const step: number = count === 1
      ? closing !== undefined && closing > 0 ? 60 / closing : NaN
      : source.mode === "regularized" ? (last - first) / (count - 1)
      : times[count - 1]! - times[count - 2]!;
    function at(i: number): number {
      if (i === count) return last + step;
      if (i === count - 1) return last;
      return source.mode === "regularized" ? first + i * step : times![i]! - inputs.start;
    }
    beat = at(index);
    previous = index ? at(index - 1) : 0;
  }
  return beat - (beat - previous) * lead;
}
