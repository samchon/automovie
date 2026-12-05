import type { IHumanBikeGuidePath } from "./IHumanBikeGuidePath";
import type { IHumanBikeGuideStep } from "./IHumanBikeGuideStep";
import { prepareBikeGuideIndexAt } from "./prepareBikeGuideIndexAt";

/**
 * Step length over stature at a normal walk (Murray, Drought and Kory 1964;
 * Grieve and Gear 1966).
 */
const STEP: number = 0.41;

/**
 * Running cadence, steps per second: about 170 steps a minute at a
 * recreational run (Heiderscheit et al. 2011, Med Sci Sports Exerc 43:296).
 */
const CADENCE: number = 2.8;

/**
 * Plan the footsteps between successive bicycle stops.
 *
 * Widen steps where the bicycle outruns a walking stride. Absorb a remainder
 * shorter than a quarter step and bring the second foot alongside at the stop.
 */
export function planBikeGuideSteps(
  path: IHumanBikeGuidePath,
  from: number,
  to: number,
  stature: number,
): IHumanBikeGuideStep[] {
  const walking: number = STEP * stature;
  const indexAt: (distance: number) => number = prepareBikeGuideIndexAt(path);
  const timeAt: (distance: number) => number = prepareTimeAt(path);
  const steps: IHumanBikeGuideStep[] = [];
  let reached: number = from;
  while (to - reached > 1e-3) {
    const i: number = Math.max(1, indexAt(reached));
    const speed: number =
      (path.distances[i]! - path.distances[i - 1]!) /
      (path.times[i]! - path.times[i - 1]!);
    const length: number = Math.max(walking, speed / CADENCE);
    const at: number = to - reached <= 1.25 * length ? to : reached + length;
    steps.push({ at, land: timeAt(at - (at - reached) / 2) });
    if (at === to) steps.push({ at, land: timeAt(to - (at - reached) / 4) });
    reached = at;
  }
  return steps;
}

/**
 * The action second at which the path first covers a distance, interpolated
 * between samples.
 */
function prepareTimeAt(path: IHumanBikeGuidePath): (distance: number) => number {
  const indexAt: (distance: number) => number = prepareBikeGuideIndexAt(path);
  return (distance: number): number => {
    const index: number = indexAt(Math.max(0, distance));
    if (index === 0) return 0;
    const d0: number = path.distances[index - 1]!;
    const d1: number = path.distances[index]!;
    const u: number = d1 > d0 ? (distance - d0) / (d1 - d0) : 1;
    return (
      path.times[index - 1]! +
      Math.min(1, Math.max(0, u)) *
        (path.times[index]! - path.times[index - 1]!)
    );
  };
}
