import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IGaitManner } from "./IGaitManner";

/**
 * Factor each step's time by a limp and by the walk's own variation.
 *
 * A limp shortens every step that stands on the spared leg by its share and
 * lengthens the others by the same. The variation keeps the mean step, so the
 * walk keeps its speed. A called cadence does not vary.
 *
 * @param swinging The foot each step swings; the other one bears it.
 * @param draw A standard normal value for a step index; no variation when
 *   absent.
 * @returns One factor per step.
 */
export function varyStepPeriods(
  swinging: readonly AutoMovieHumanSide[],
  gait: Pick<IGaitManner, "limp" | "unevenness" | "called">,
  draw: ((step: number) => number) | undefined,
): number[] {
  const { limp, unevenness = 1, called = false } = gait;
  const offsets: readonly number[] = swinging.map(
    (_side: AutoMovieHumanSide, k: number): number =>
      draw && !called
        ? Math3.clamp(VARIATION * unevenness * draw(k), -STRETCH, STRETCH)
        : 0,
  );
  const mean: number = offsets.reduce((sum: number, offset: number): number => sum + offset, 0) /
    offsets.length;
  return swinging.map((side: AutoMovieHumanSide, k: number): number => {
    const limped: number = !limp
      ? 1
      : side === limp.side
        ? 1 + limp.share
        : 1 - limp.share;
    return limped * (1 + offsets[k]! - mean);
  });
}

// The stride-to-stride variability of a grown walk: 1.9 percent at 11 years, where
// it nears an adult's (Hausdorff, Zemany, Peng and Goldberger 1999, Journal of
// Applied Physiology 86:1040). Healthy young adults stay below 3 percent
// (Beauchet et al. 2009, Journal of NeuroEngineering and Rehabilitation 6:32).
const VARIATION: number = 0.019;

// The most a step's time may stretch, by the walk's contract.
const STRETCH: number = 0.2;
