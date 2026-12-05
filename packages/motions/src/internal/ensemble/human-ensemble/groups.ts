import type { IAutoMovieMotionHumanEnsemble, IAutoMovieRandom } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { stream as humanAttributeStream } from "../human-attribute/stream";

/**
 * Sub-ensembles that walk together, as many pedestrians do in twos and threes
 * (Moussaïd et al. 2010): members are taken in index order, and an ungrouped
 * member starts a group with probability `q` whose size is drawn from
 * `sizes`, taking the next members. With `s` the mean size, a start share `q
 * = share / (s - share (s - 1))` puts `share` of the members in groups on
 * average, since `q s / (q s + 1 - q)` of them are grouped.
 * Parameter ensemble: The ensemble.
 * Parameter spec: The grouped share in [0, 1] and the group sizes allowed, each
 * at least 2.
 * Returns: The groups, in index order; members not in one walk alone.
 * When the share lies outside [0, 1] or a size is
 * below 2.
 */
export function groups(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  spec: IAutoMovieMotionHumanEnsemble.IGroupsSpec,
): IAutoMovieMotionHumanEnsemble.IGroup[] {
  if (
    spec.share < 0 ||
    spec.share > 1 ||
    spec.sizes.length === 0 ||
    spec.sizes.some((s: number): boolean => s < 2)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${ensemble.input.id}.groups`,
      value: spec,
      reason:
        "a grouped share lies in [0, 1] and every group size is a whole number of at least 2",
      fix: "give a share in [0, 1] and sizes of 2 or more",
    });
  const mean: number =
    spec.sizes.reduce((a: number, b: number): number => a + b, 0) /
    spec.sizes.length;
  const start: number = spec.share / (mean - spec.share * (mean - 1));
  const out: IAutoMovieMotionHumanEnsemble.IGroup[] = [];
  const n: number = ensemble.members.length;
  for (let i: number = 0; i < n; ) {
    const random: IAutoMovieRandom = humanAttributeStream(
      ensemble.input.seed,
      ensemble.input.id,
      i,
      "group",
    );
    const size: number =
      spec.sizes[
        Math.min(
          spec.sizes.length - 1,
          Math.floor(random.float(1) * spec.sizes.length),
        )
      ]!;
    if (random.float(0) < start && i + size <= n) {
      out.push({
        index: out.length,
        members: Array.from(
          { length: size },
          (_: unknown, k: number): number => i + k,
        ),
      });
      i += size;
    } else ++i;
  }
  return out;
}
