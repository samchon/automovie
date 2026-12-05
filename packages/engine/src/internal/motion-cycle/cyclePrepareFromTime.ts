import type { IAutoMovieMotionCycle } from "@automovie/interface";

import { prepareCycle } from "./prepareCycle";

/**
 * Prepare a constant-frequency cycle on the caller's clock.
 */
export function cyclePrepareFromTime(
  props: IAutoMovieMotionCycle.ITime,
): IAutoMovieMotionCycle.IPlanned {
  const { frequency, start }: IAutoMovieMotionCycle.ITime = props;
  if (frequency <= 0)
    throw new Error(
      `AutoMovieEngineMotionCycle: frequency ${frequency} is not positive`,
    );
  const end: number = props.end ?? Infinity;
  if (end <= start)
    throw new Error(
      `AutoMovieEngineMotionCycle: the end ${end} s does not follow the start ${start} s`,
    );
  const offset: number = props.offset ?? 0;
  const last: number = offset + frequency * (end - start);
  const period: number = 1 / frequency;
  return prepareCycle(props.name, offset, props.footfalls ?? [], {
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
}
