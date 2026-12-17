import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IPlacedLeaf } from "./IPlacedLeaf";
import { prepareRunOn } from "./prepareRunOn";

export function prepareSample(
  length: number,
  closed: boolean,
  placed: readonly IPlacedLeaf[],
): (distance: number) => AutoMovieCoreMotionPath.ISample {
  const after: (distance: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      placed.length,
      (index: number): number => placed[index]!.leaf.from,
    );
  const sampleLeaf = (
    index: number,
    distance: number,
  ): AutoMovieCoreMotionPath.ISample => {
    const { leaf, sample }: IPlacedLeaf = placed[index]!;
    return sample(leaf.ratio(distance - leaf.from), distance);
  };
  const inside = (distance: number): AutoMovieCoreMotionPath.ISample =>
    sampleLeaf(Math.max(0, after(distance) - 1), distance);
  if (closed)
    return (distance: number): AutoMovieCoreMotionPath.ISample =>
      inside(AutoMovieCoreMath.positiveModulo(distance, length));
  const before: (distance: number) => AutoMovieCoreMotionPath.ISample =
    prepareRunOn(sampleLeaf(0, 0));
  const afterEnd: (distance: number) => AutoMovieCoreMotionPath.ISample =
    prepareRunOn(sampleLeaf(placed.length - 1, length));
  return (distance: number): AutoMovieCoreMotionPath.ISample =>
    distance < 0
      ? before(distance)
      : distance > length
        ? afterEnd(distance)
        : inside(distance);
}
