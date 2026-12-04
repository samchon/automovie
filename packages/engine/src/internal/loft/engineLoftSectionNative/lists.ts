import type { IAutoMovieResult } from "@automovie/interface";

/*
 * Each quarter's ordered split points: one split as a one-point list, a split
 * list as it stands; a source declaring both is refused.
 */
export function lists<T>(
  splits: readonly T[] | undefined,
  pieces: readonly (readonly T[])[] | undefined,
): IAutoMovieResult<(readonly T[])[] | undefined> {
  if (splits !== undefined && pieces !== undefined)
    return {
      success: false,
      reason:
        "the source declares both one split per quarter and a split list per quarter",
    };
  if (splits !== undefined)
    return { success: true, value: splits.map((split: T): T[] => [split]) };
  return {
    success: true,
    value: pieces?.map((list: readonly T[]): readonly T[] => list),
  };
}
