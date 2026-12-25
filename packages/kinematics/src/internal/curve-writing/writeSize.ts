import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";

/**
 * Write a number of an influence over some seconds, or answer `null` when none of its keys has a second.
 *
 * @param scalar The number or its keys, after their terms were read.
 * @param interval Seconds, which may have no length.
 */
export function writeSize(
  seconds: Float64Array,
  { moments }: Pick<IAutoMovieResolvedStatement, "moments">,
  scalar: AutoMovieKinematicsNumberWriting.IProps["scalar"],
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve | null {
  return AutoMovieKinematicsNumberWriting.write({
    scalar,
    // Both moments of its time stand before those of the keys.
    seconds: typeof scalar === "number" ? [] : Array.from(moments.subarray(2, 2 + scalar.keys.length), (
      moment,
    ) => seconds[moment]!),
    interval: { start, end: start < end ? end : start + 1 },
  });
}
