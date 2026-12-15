import type {
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanCaptureBodyCombinations } from "./listHumanCaptureBodyCombinations";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";

/**
 * List the whole-body combinations and single-joint sweep for #5118.
 * Append the fitted chest reach when the caller has a skin. Skeleton-only
 * measurements can exercise the entire angular range without a surface.
 *
 * @param skeleton The prepared skeleton whose ranges bound the sweep.
 * @param chest The right palm reach fitted to the opposite clavicle.
 * @returns The poses in the subjects' order.
 */
export function listHumanCaptureBodyEntries(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
  chest?: readonly IAutoMovieJointPose[],
): IHumanCapturePoseEntry[] {
  const entries: IHumanCapturePoseEntry[] = [
    ...listHumanCaptureBodyCombinations(skeleton),
    ...sweepHumanCaptureJoints(skeleton),
  ];
  if (chest !== undefined)
    entries.push({ name: "arm-across-chest", joints: chest, supplemental: true });
  return entries;
}
