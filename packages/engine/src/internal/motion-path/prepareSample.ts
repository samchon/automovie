import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

import type { IPlacedLeaf } from "./IPlacedLeaf";
import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
import { prepareRunOn } from "./prepareRunOn";

export function prepareSample(
  length: number,
  closed: boolean,
  placed: readonly IPlacedLeaf[],
): (distance: number) => AutoMovieEngineMotionPath.ISample {
  const after: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      placed.length,
      (index: number): number => placed[index]!.leaf.from,
    );
  const sampleLeaf = (
    index: number,
    distance: number,
  ): AutoMovieEngineMotionPath.ISample => {
    const { leaf, sample }: IPlacedLeaf = placed[index]!;
    return sample(leaf.ratio(distance - leaf.from), distance);
  };
  const inside = (distance: number): AutoMovieEngineMotionPath.ISample =>
    sampleLeaf(Math.max(0, after(distance) - 1), distance);
  if (closed)
    return (distance: number): AutoMovieEngineMotionPath.ISample =>
      inside(AutoMovieEngineMath.positiveModulo(distance, length));
  const before: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareRunOn(sampleLeaf(0, 0));
  const afterEnd: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareRunOn(sampleLeaf(placed.length - 1, length));
  return (distance: number): AutoMovieEngineMotionPath.ISample =>
    distance < 0
      ? before(distance)
      : distance > length
        ? afterEnd(distance)
        : inside(distance);
}
