import type { IAutoMovieMotionInterval, IAutoMovieResolvedStatement, IAutoMovieStagedCurve } from "@automovie/interface";

import { writeKeys } from "../motion-addition/writeKeys";

/**
 * The stated share of a relation in the load, over an interval.
 *
 * It is `undefined` for a statement without a stated share, and `null` when no key of the
 * share ever comes. No field behind the load names a moment, so the last moments of the
 * relation are those of the keys.
 *
 * @param seconds The second of each moment, not a number for one that never comes.
 */
export function shareCurve(
  { statement, moments }: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve | null | undefined {
  if (statement.type !== "relation" || statement.load?.type !== "share") return undefined;
  const { share } = statement.load;
  const keys: Int32Array = typeof share === "number" ? new Int32Array(0) : moments.subarray(moments.length - share.keys.length);
  return writeKeys(share, Array.from(keys, (moment: number): number => seconds[moment]), start, end);
}
