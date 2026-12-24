import type {
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieMotionMovementClothDressing as Dressing,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGarmentBranch } from "./IGarmentBranch";
import type { IGarmentKey } from "./IGarmentKey";
import { dressingFailure } from "./dressingFailure";
import { replayBranch } from "./replayBranch";

/**
 * A new grip first has to meet the freely moving cloth. Apply its target
 * only on subsequent steps, including the last step before release. The
 * incoming velocity and any competing targets are checked on the result.
 */
export function replayDressing(
  source: Parameters<typeof replayBranch>[0],
  keys: readonly IGarmentKey[],
  supports: readonly Dressing.ISupport[],
  particles: readonly number[],
  targets: readonly (readonly Vector[])[],
): IAutoMovieResult<IGarmentBranch, IAutoMovieMotionError, null> {
  const { boundaries, domain } = source.input;
  const fixed = new Set(domain.anchors.map((pin) => pin.particle));
  const schedule: Boundary[] = [];
  const end = keys.at(-1)!.time;
  let changed = false;
  for (const [i, key] of keys.entries()) {
    const { time, step } = key;
    if (time !== Math.min(end, step * domain.solver.fixedStepDuration))
      continue;
    const boundary = boundaries[step]!;
    const anchors = [...boundary.anchors];
    for (const [j, support] of supports.entries()) {
      // A worn garment is led to step zero, already on the hold that it begins on.
      const begun = i || !source.input.worn
        ? time > support.start
        : time === support.start;
      if (!begun || time > support.end) continue;
      const particle = particles[j]!;
      if (
        fixed.has(particle) ||
        anchors.some((pin) => pin.particle === particle)
      )
        continue;
      anchors.push({ particle, position: targets[i]![j]! });
      changed = true;
    }
    schedule.push({ ...boundary, anchors });
  }
  // The staged history keeps no topology of its cuts, which the cuffs are checked on.
  if (!changed && !source.input.worn?.cuts?.length)
    return { success: true, value: { keys, solved: null } };
  const result = replayBranch(source, schedule, keys);
  return result.success
    ? { success: true, value: result.value }
    : dressingFailure("supports", domain.id, result.errors[0]!.reason);
}
