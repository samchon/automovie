import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

/** The number of hard anchors a soft prop's domain holds its material by. */
export function softAnchorCount(
  soft: IAutoMovieMotionHumanProp.ISoftDomain,
): number {
  if ("lattice" in soft || "rest" in soft) return soft.anchors.length;
  if (soft.type === "textile") return soft.anchors?.length ?? 0;
  // A cord hangs from the two ends of its owner's span.
  return 2;
}
