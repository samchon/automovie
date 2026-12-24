import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointFollow,
  IAutoMovieSkeleton,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Report the follows that no pose can be completed with: joints that are not
 * parent, child and grandchild, a zero direction, and numbers outside their
 * range.
 */
export function validateJointFollows(
  skeleton: Pick<IAutoMovieSkeleton, "bones" | "follows">,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const parents: ReadonlyMap<
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone | null
  > = new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent]));
  (skeleton.follows ?? []).forEach((follow: IAutoMovieJointFollow, i): void => {
    const own: string = `${path}.follows[${i}]`;
    for (const [child, parent] of [["of", "bone"], ["toward", "of"]] as const)
      if (parents.get(follow[child]) !== follow[parent])
        collector.push(
          "type",
          `${own}.${child}`,
          `a child of ${follow[parent]}`,
          follow[child],
        );
    const { from, after, share, ease }: IAutoMovieJointFollow = follow;
    const length: number = Math.hypot(from.x, from.y, from.z);
    if (!(length > 0 && length < Infinity))
      collector.push("range", `${own}.from`, "a finite direction, not zero", from);
    if (!(after >= 0 && after <= 180))
      collector.push("range", `${own}.after`, "0 to 180 degrees", after);
    if (!Number.isFinite(share))
      collector.push("range", `${own}.share`, "a finite number", share);
    if (!(ease > 0 && ease < Infinity))
      collector.push("range", `${own}.ease`, "a finite angle above zero", ease);
  });
}
