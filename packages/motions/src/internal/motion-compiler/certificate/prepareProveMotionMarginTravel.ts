import type { IMotionMarginTravel } from "./IMotionMarginTravel";
import type { IMotionSpan } from "./IMotionSpan";
import type { MotionMarginProver } from "./MotionMarginProver";

/**
 * What one read proves of a margin bounded by travel: the part of the gap
 * around the second that its parts cannot leave far enough to use the margin up.
 *
 * Klampt's `CheckRamp` with a distance checker, `Cpp/Modeling/DynamicPath.cpp`
 * at commit 371bb98478eb5edf170dc21c8c3f0aa200ce7bac (BSD-3-Clause, Copyright
 * (c) 2025, the Trustees of University of Illinois): a section is free when the
 * distance at one of its states exceeds the farthest the path goes from there
 * inside the section, and is halved otherwise. One read serves every halving
 * around its own second, since the travel costs far less than the read.
 */
export function prepareProveMotionMarginTravel<State>(
  margin: IMotionMarginTravel<State>,
): MotionMarginProver<State> {
  return (
    state: State,
    { start, end }: IMotionSpan,
    time: number,
    value: number,
  ): IMotionSpan | undefined => {
    if (!(value >= 0) || !Number.isFinite(margin.travel(state, time, time)))
      return undefined;
    let radius: number = Math.max(time - start, end - time);
    for (;;) {
      const own: IMotionSpan = {
        start: Math.max(start, time - radius),
        end: Math.min(end, time + radius),
      };
      // A span without length proves nothing of a longer gap.
      if (own.start === own.end && start !== end) return undefined;
      const travel: number = margin.travel(state, own.start, own.end);
      if (travel <= value) return own;
      if (travel <= margin.resolution || own.start === own.end)
        return undefined;
      radius /= 2;
    }
  };
}
