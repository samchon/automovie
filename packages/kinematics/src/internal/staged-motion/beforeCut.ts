import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** A cut owns its second, even when another moment has the same time. */
export function beforeCut(
  { cuts }: Pick<IAutoMovieResolvedStatement, "cuts">,
  seconds: Float64Array,
  second: number,
): boolean {
  for (const moment of cuts)
    if (seconds[moment]! <= second) return false;
  return true;
}
