import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { CRAB_WALK_LIFT } from "./CRAB_WALK_LIFT";
import type { ICrabWalkClock } from "./ICrabWalkClock";

/**
 * Where an end stands along the travel at a progress, in strides, and how
 * high it lifts: it swings over the first half of each of its cycles, on a
 * minimum-jerk trajectory lifted on a half sine, and stands over the second.
 * Parameter clock: The crawl's clock.
 * Parameter phase: The end's phase.
 * Returns: The reader of the strides walked and the lift, metres, at the
 * progress, cycles.
 */
export function prepareCrabWalkStep(
  clock: Pick<ICrabWalkClock, "cycles">,
  phase: number,
): (progress: number) => readonly [number, number] {
  const { cycles }: Pick<ICrabWalkClock, "cycles"> = clock;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (progress: number): readonly [number, number] => {
    const c: number = progress - phase;
    if (c <= 0) return [0, 0];
    const k: number = Math.floor(c);
    const f: number = c - k;
    if (k >= cycles) return [cycles, 0];
    if (f >= 0.5) return [k + 1, 0];
    const eased: number = share(f / 0.5);
    return [k + eased, Math.sin(Math.PI * eased) * CRAB_WALK_LIFT];
  };
}
