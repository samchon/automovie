import type { IAutoMovieJointFollow } from "@automovie/interface";

/** Turn of a joint that follows a segment raised by `raise`, both in degrees. */
export function jointFollowTurn(
  { after, share, ease }: Pick<IAutoMovieJointFollow, "after" | "share" | "ease">,
  raise: number,
): number {
  const over: number = Math.max(0, raise - after);
  return (share * over * over) / (over + ease);
}
