import type { IAutoMovieSkeleton } from "@automovie/interface";

import { HUMAN_CAPTURE_BODY_COMBINATIONS } from "./HUMAN_CAPTURE_BODY_COMBINATIONS";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";

/**
 * List the poses of the whole-body comparison with MetaHuman (#5118): the
 * combinations of `HUMAN_CAPTURE_BODY_COMBINATIONS`, then the sweep of every
 * joint by `sweepHumanCaptureJoints`.
 *
 * @param skeleton The prepared skeleton whose ranges bound the sweep.
 * @returns The poses in the subjects' order.
 */
export function listHumanCaptureBodyEntries(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
): IHumanCapturePoseEntry[] {
  return [
    ...HUMAN_CAPTURE_BODY_COMBINATIONS,
    ...sweepHumanCaptureJoints(skeleton),
  ];
}
