import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { defaulted } from "./defaulted";
import { mechanismOf } from "./mechanismOf";

/**
 * How long a mechanism's drive takes, seconds: the phase a law gives the move
 * between `drive`'s `at` and `until`, read without arithmetic.
 */
export function gripDuration(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IDuration,
): number {
  return defaulted(context, mechanismOf(props.mechanism.type).duration)
    .value;
}
