import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IPlacedPath } from "./IPlacedPath";
import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";
import { prepareNearest } from "./prepareNearest";
import { prepareSample } from "./prepareSample";

/** The readers of a placed path by arc length. */
export function readPlacedPath({
  closed,
  segments,
  bake,
  placed,
}: IPlacedPath): AutoMovieCoreMotionPath.IPointed {
  const starts: number[] = bake.leaves
    .filter((leaf: IBakeMotionPathPathLeaf): boolean => leaf.low === 0)
    .map((leaf: IBakeMotionPathPathLeaf): number => leaf.from);
  return {
    length: bake.length,
    closed,
    points: closed ? starts : [...starts, bake.length],
    at: prepareSample(bake.length, closed, placed),
    nearest: prepareNearest(segments, bake, placed),
  };
}
