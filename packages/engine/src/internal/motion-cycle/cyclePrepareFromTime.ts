import type { IAutoMovieMotionCycle, IAutoMovieResult } from "@automovie/interface";

import type { IAutoMovieEngineKernelError } from "../../motion/IAutoMovieEngineKernelError";
import { prepareCycle } from "./prepareCycle";
import { refuseCycle } from "./refuseCycle";

/**
 * Prepare a constant-frequency cycle on the caller's clock.
 */
export function cyclePrepareFromTime(
  props: IAutoMovieMotionCycle.ITime,
): IAutoMovieResult<IAutoMovieMotionCycle.IPlanned, IAutoMovieEngineKernelError<"frequency" | "start" | "end" | "offset">, null> {
  const { frequency, start }: IAutoMovieMotionCycle.ITime = props;
  if (!(0 < frequency && Number.isFinite(frequency)))
    return refuseCycle("frequency", "frequency", frequency, `frequency ${frequency} must be finite and positive`,
      "give a finite positive frequency", { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "Hz" });
  if (!Number.isFinite(start))
    return refuseCycle("start", "start", start, `the start ${start} s is not finite`, "give a finite start second", null);
  const end: number = props.end ?? Infinity;
  if (!(end > start))
    return refuseCycle("end", "end", end, `the end ${end} s does not follow the start ${start} s`,
      "give an end second after the start or omit it for an open cycle",
      { kind: "range", minimum: start, maximum: null, open: "minimum", unit: "s" });
  const offset: number = props.offset ?? 0;
  if (!Number.isFinite(offset))
    return refuseCycle("offset", "offset", offset, `the phase offset ${offset} is not finite`, "give a finite phase offset", null);
  const last: number = offset + frequency * (end - start);
  const period: number = 1 / frequency;
  const value = prepareCycle(props.name, offset, props.footfalls ?? [], {
    turns: (t: number): number =>
      t < start ? offset : offset + frequency * (Math.min(t, end) - start),
    period: (t: number): number => start <= t && t < end ? period : Infinity,
    when: (turns: number): number => {
      if (turns <= offset) return start;
      if (turns > last) return Infinity;
      if (turns === last) return end;
      return start + (turns - offset) / frequency;
    },
  });
  return { success: true, value };
}
