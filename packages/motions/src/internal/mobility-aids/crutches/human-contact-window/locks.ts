import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareLockStep } from "./prepareLockStep";
import type { ILock as IHumanContactWindowLock } from "./ILock";
import type { ILockStep as IHumanContactWindowLockStep } from "./ILockStep";

/**
 * One foot's lock offsets over its samples: the source's `contact_update` run
 * at the step `1 / RATE` from `contact_reset`, its blends by
 * `inertialize_transition` and `inertialize_update`, the offset of the shown
 * contact from the animated toe after each update, held above the floor
 * beneath it where one is given.
 */
export function locks(
  points: readonly IAutoMovieVector3[],
  states: readonly boolean[],
  floor?: (toe: IAutoMovieVector3) => number,
): IAutoMovieVector3[] {
  const step: ReturnType<typeof prepareLockStep> = prepareLockStep(floor);
  const out: IAutoMovieVector3[] = [];
  // contact_reset.
  let lock: IHumanContactWindowLock = {
    state: false,
    held: false,
    point: points[0]!,
    target: points[0]!,
    offsetX: { x: 0, y: 0, z: 0 },
    offsetV: { x: 0, y: 0, z: 0 },
  };
  for (let sample: number = 0; sample < points.length; ++sample) {
    const updated: IHumanContactWindowLockStep = step(lock, points[sample]!, states[sample]!);
    out.push(updated.offset);
    lock = updated.lock;
  }
  return out;
}
