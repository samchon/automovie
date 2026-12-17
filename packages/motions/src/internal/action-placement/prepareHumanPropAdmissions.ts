import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";
import { isFixedWorldFrameTarget } from "../reference-frames/isFixedWorldFrameTarget";

/**
 * Separate the predicates that admitted a command from its playback inputs.
 *
 * A world frame is constant. A guarded prop root is read by the composed
 * tracks at sample time. When the command used no other prop values to fit
 * its curves, only its admission checks depend on the final placement.
 */
export function prepareHumanPropAdmissions(
  reads: readonly IPropRead[],
  motion: IAutoMovieMotionHumanPrepared,
): (() => boolean) | undefined {
  if (reads.length === 0) return undefined;
  function guarded(read: IPropRead): boolean {
    return read.admissions !== undefined && !read.dynamic &&
      read.maxFrameTime === -Infinity && read.maxStateTime === -Infinity;
  }
  if (!reads.every(guarded)) return undefined;
  for (const { target } of motion.inputs)
    if (!isFixedWorldFrameTarget(target) &&
        (target.type !== "root" ||
          !reads.some((read: IPropRead): boolean => read.subject === target.entity)))
      return undefined;
  // Selecting a successor samples these same readers on the outgoing curve.
  // Those live reads cannot change which values built that curve.
  const checks: (() => boolean)[] = reads.flatMap(
    (read: IPropRead): (() => boolean)[] => read.admissions!,
  );
  return (): boolean => checks.every((check: () => boolean): boolean =>
    check(),
  );
}
