import type { IFollowPathCorner } from "./IFollowPathCorner";
import type { IFollowPathSegment } from "./IFollowPathSegment";
import { prepareFollowPathBlendYaw } from "./prepareFollowPathBlendYaw";

/**
 * Each stretch's reader of the facing at arc length `s`, linearly blended inside
 * a corner window.
 */
export function prepareFollowPathYaws(
  segments: readonly IFollowPathSegment[],
  halfWindows: readonly number[],
): readonly ((s: number) => number)[] {
  const corners: readonly (IFollowPathCorner | undefined)[] = segments.map(
    (seg: IFollowPathSegment, k: number): IFollowPathCorner | undefined => {
      const half: number = halfWindows[k]!;
      if (k === 0 || half <= 0) return undefined;
      const before: IFollowPathSegment = segments[k - 1]!;
      return {
        half,
        blend: prepareFollowPathBlendYaw(before.yawDeg, seg.yawDeg),
      };
    },
  );
  return segments.map(
    (seg: IFollowPathSegment, k: number): ((s: number) => number) => {
      const entry: IFollowPathCorner | undefined = corners[k];
      const exit: IFollowPathCorner | undefined = corners[k + 1];
      const end: number = seg.from + seg.length;
      return (s: number): number =>
        exit !== undefined && s >= end - exit.half
          ? exit.blend((s - (end - exit.half)) / (2 * exit.half))
          : entry !== undefined && s < seg.from + entry.half
            ? entry.blend((s - (seg.from - entry.half)) / (2 * entry.half))
            : seg.yawDeg;
    },
  );
}
