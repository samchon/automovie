import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IPlacedLeaf } from "./IPlacedLeaf";
import type { ISegmentLine } from "./ISegmentLine";
import type { IPathBake as IBakeMotionPathPathBake } from "./bake-motion-path/IPathBake";
import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./catmull-rom-segment/IPathCubic";
import { prepareHullDistanceSquared } from "./prepareHullDistanceSquared";
import { prepareNormalQuintic } from "./prepareNormalQuintic";

/**
 * The nearest place: on each segment whose control hull lies nearer than the
 * best so far, the roots of `(r(u) - p) . r'(u)`, a quintic, and the two ends.
 */
export function prepareNearest(
  segments: readonly ICatmullRomSegmentPathCubic[],
  bake: IBakeMotionPathPathBake,
  placed: readonly IPlacedLeaf[],
): (point: IAutoMovieVector3) => AutoMovieCoreMotionPath.INearest {
  let next: number = 0;
  const lines: ISegmentLine[] = segments.map(
    (segment: ICatmullRomSegmentPathCubic, k: number): ISegmentLine => {
      const first: number = next;
      while (next < placed.length && placed[next]!.leaf.segment === k) ++next;
      const count: number = next - first;
      const firstAfter: (u: number) => number =
        AutoMovieCoreKeyframeSearch.prepareFirstAfter(
          count,
          (index: number): number => placed[first + index]!.leaf.high,
        );
      return {
        cubic: bake.cubics[k]!,
        hull: prepareHullDistanceSquared(segment),
        quintic: prepareNormalQuintic(segment),
        leafAt: (u: number): IPlacedLeaf =>
          placed[first + Math.min(count - 1, firstAfter(u))]!,
      };
    },
  );
  return (point: IAutoMovieVector3): AutoMovieCoreMotionPath.INearest => {
    let best: number = Infinity;
    let segment: number = 0;
    let ratio: number = 0;
    for (const [k, line] of lines.entries()) {
      if (line.hull(point) >= best) continue;
      for (const u of [
        0,
        ...AutoMovieCoreMath.polynomialUnitRoots(line.quintic(point)),
        1,
      ]) {
        const place: IAutoMovieVector3 = line.cubic.point(u);
        const x: number = place.x - point.x;
        const y: number = place.y - point.y;
        const z: number = place.z - point.z;
        const squared: number = x * x + y * y + z * z;
        if (squared >= best) continue;
        best = squared;
        segment = k;
        ratio = u;
      }
    }
    const line: ISegmentLine = lines[segment]!;
    const { leaf, sample }: IPlacedLeaf = line.leafAt(ratio);
    return {
      ...sample(ratio, leaf.from + line.cubic.length(leaf.low, ratio)),
      gap: Math.sqrt(best),
    };
  };
}
