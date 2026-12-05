import type { IAutoMovieMotionCycle } from "@automovie/interface";

import { prepareCycle } from "./prepareCycle";

/**
 * Publish a caller's clock with fractional phase and completed wraps.
 */
export function cyclePrepareFromTurns(
  props: IAutoMovieMotionCycle.ITurns,
): IAutoMovieMotionCycle.IPlanned {
  return prepareCycle(props.name, props.offset ?? 0, props.footfalls ?? [], {
    turns: props.turns,
    period: props.period,
    when: props.when,
  });
}
