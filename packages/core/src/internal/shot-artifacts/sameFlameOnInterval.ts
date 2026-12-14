import type { IAutoMovieFlameCue } from "@automovie/interface";

/**
 * Whether two optional burning intervals are the same: both absent, or both
 * present with equal start and end seconds.
 */
export function sameFlameOnInterval(
  left: IAutoMovieFlameCue.IOnInterval | undefined,
  right: IAutoMovieFlameCue.IOnInterval | undefined,
): boolean {
  if (left === undefined || right === undefined) return left === right;
  return left.start === right.start && left.end === right.end;
}
