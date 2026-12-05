import type { IAutoMovieMotionStride, IAutoMovieMotionGround } from "@automovie/interface";

import { LEVEL } from "./LEVEL";
import type { IIndexed } from "./IIndexed";
import { prepareFoot } from "./prepareFoot";

/**
 * Prepare one limb's stances and swings over a window, as a pure function of
 * time.
 */
export function stridePreparePlan(
  props: IAutoMovieMotionStride.IProps,
): IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure {
  const touchdown: number = props.footfall.touchdown;
  const duty: number = props.footfall.duty;
  if (duty <= 0 || duty >= 1)
    return {
      success: false,
      reason: `the duty factor ${duty} is not inside (0, 1)`,
    };
  if (touchdown < 0 || touchdown >= 1)
    return {
      success: false,
      reason: `the touchdown share ${touchdown} is not inside [0, 1)`,
    };
  if (props.lift < 0)
    return { success: false, reason: `the lift ${props.lift} m is negative` };
  if (props.end < props.start)
    return {
      success: false,
      reason: `the window ends at ${props.end} s before it starts at ${props.start} s`,
    };
  const ground: IAutoMovieMotionGround = props.ground ?? LEVEL;

  // Include the stances that bound a swing at either end of the window.
  const first: number = Math.floor(
    props.cycle.turns(props.start) - touchdown,
  );
  const ending: number = Math.floor(props.cycle.turns(props.end) - touchdown);
  let last: number = ending;
  const stances: IIndexed[] = [];
  for (let index: number = first; index <= last; ++index) {
    const start: number = props.cycle.when(index + touchdown);
    // A stopped cycle never reaches this touchdown or any later one.
    if (start === Infinity) break;
    const end: number = props.cycle.when(index + touchdown + duty);
    stances.push({ index, start, end });
    if (index === ending && end <= props.end) ++last;
  }
  return prepareFoot(props, ground, stances);
}
