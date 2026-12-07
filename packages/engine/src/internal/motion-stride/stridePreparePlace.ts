import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
} from "@automovie/interface";

import type { IIndexed } from "./IIndexed";
import { LEVEL } from "./LEVEL";
import { prepareFoot } from "./prepareFoot";

/**
 * Prepare one limb's swings between stances given as windows of film seconds, as
 * a pure function of time: for a limb whose touchdown and duty change from
 * stride to stride, as a legged law's stances do across a change of gait or
 * at a square halt.
 */
export function stridePreparePlace(
  props: IAutoMovieMotionStride.IPlace,
): IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure {
  if (props.stances.length === 0)
    return { success: false, reason: "no stance window is given" };
  for (let k: number = 0; k < props.stances.length; ++k) {
    const window: IAutoMovieMotionStride.IWindow = props.stances[k]!;
    if (window.end < window.start)
      return {
        success: false,
        reason: `stance ${k} lifts at ${window.end} s before it lands at ${window.start} s`,
      };
    if (k > 0 && window.start < props.stances[k - 1]!.end)
      return {
        success: false,
        reason: `stance ${k} lands at ${window.start} s before stance ${k - 1} lifts at ${props.stances[k - 1]!.end} s`,
      };
  }
  if (props.lift < 0)
    return { success: false, reason: `the lift ${props.lift} m is negative` };
  if (props.end < props.start)
    return {
      success: false,
      reason: `the window ends at ${props.end} s before it starts at ${props.start} s`,
    };
  const ground: IAutoMovieMotionGround = props.ground ?? LEVEL;
  return prepareFoot(
    props,
    ground,
    props.stances.map(
      (
        window: IAutoMovieMotionStride.IWindow,
        index: number,
      ): IIndexed => ({ index, start: window.start, end: window.end }),
    ),
  );
}
