import type {
  IAutoMovieMotionError,
  IAutoMovieMotionMovementClothDressing as Dressing,
  IAutoMovieResult,
  IAutoMovieSoftBodyBoundarySample as Boundary,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody as Soft } from "@automovie/physics";

import type { IReplayInput } from "../../playback/IReplayInput";
import type { IGarmentKey } from "./IGarmentKey";
import { dressingFailure } from "./dressingFailure";

/**
 * A new grip first has to meet the freely moving cloth. Apply its target
 * only on subsequent steps, including the last step before release. The
 * incoming velocity and any competing targets are checked on the result.
 */
export function replayDressing(
  source: IReplayInput,
  keys: readonly IGarmentKey[],
  supports: readonly Dressing.ISupport[],
  particles: readonly number[],
  targets: readonly (readonly Vector[])[],
): IAutoMovieResult<readonly IGarmentKey[], IAutoMovieMotionError, null> {
  const { boundaries, domain } = source;
  const fixed = new Set(domain.anchors.map((pin) => pin.particle));
  const schedule: Boundary[] = [];
  const end = keys.at(-1)!.time;
  let changed = false;
  for (const [i, key] of keys.entries()) {
    const { time, step } = key;
    if (time !== Math.min(end, step * domain.solver.fixedStepDuration)) continue;
    const boundary = boundaries[step]!;
    const anchors = [...boundary.anchors];
    for (const [j, support] of supports.entries()) {
      if (time <= support.start || time > support.end) continue;
      const particle = particles[j]!;
      if (fixed.has(particle) || anchors.some((pin) => pin.particle === particle)) continue;
      anchors.push({ particle, position: targets[i]![j]! });
      changed = true;
    }
    schedule.push({ ...boundary, anchors });
  }
  if (!changed) return { success: true, value: keys };
  const result = Soft.prepareReplay(domain, schedule);
  if (!result.success)
    return dressingFailure("supports", domain.id, result.errors[0]!.reason);
  return { success: true, value: keys.map(({ step, time }) => ({
    step, time, positions: result.value.positions(time),
  })) };
}
