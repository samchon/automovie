import type { IFollowPathSegment } from "./IFollowPathSegment";

/**
 * Half-width of the yaw blend at each corner (indexed by the segment the corner
 * starts): capped so adjacent corners' windows never overlap past a stretch
 * midpoint. Index 0 (the path start) has no corner.
 */
export function prepareFollowPathCornerHalfWindows(
  segments: readonly IFollowPathSegment[],
  turnWindow: number,
): number[] {
  const halves: number[] = [0];
  for (let i: number = 1; i < segments.length; ++i)
    halves.push(
      Math.min(
        turnWindow / 2,
        segments[i - 1]!.length / 2,
        segments[i]!.length / 2,
      ),
    );
  return halves;
}
