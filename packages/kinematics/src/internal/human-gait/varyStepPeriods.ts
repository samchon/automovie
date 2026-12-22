import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { GaitDraw } from "./GaitDraw";
import type { IGaitManner } from "./IGaitManner";
import { STEP_VARIATION } from "./STEP_VARIATION";
import { scatterShares } from "./scatterShares";

// The most a step's time may stretch, by the walk's contract.
const STRETCH: number = 0.2;

/**
 * Factor each step's time by a limp and by the walk's variation.
 *
 * A limp shortens every step that stands on the spared leg by its share and
 * lengthens the others by the same. The variation is the walk's own, or the one
 * that a scatter states. It keeps the mean step, so the walk keeps its speed. A
 * called cadence does not vary.
 *
 * @param swinging The foot each step swings; the other one bears it.
 * @param draw No variation when absent.
 * @returns One factor per step.
 */
export function varyStepPeriods(
  swinging: readonly AutoMovieHumanSide[],
  gait: Pick<IGaitManner, "limp" | "unevenness" | "called" | "scatter">,
  draw: GaitDraw | undefined,
): number[] {
  const { limp, unevenness = 1, called = false, scatter } = gait;
  function own(): number[] {
    const offsets: readonly number[] = swinging.map((_side: AutoMovieHumanSide, k: number): number =>
      Math3.clamp(STEP_VARIATION * unevenness * draw!(k, "period"), -STRETCH, STRETCH));
    const mean: number = offsets.reduce((sum: number, offset: number): number => sum + offset, 0) / offsets.length;
    return offsets.map((offset: number): number => 1 + offset - mean);
  }
  const varied: readonly number[] | undefined = !draw || called ? undefined
    : scatter ? scatterShares(swinging.length, scatter.period, (k: number): number => draw(k, "period")) : own();
  return swinging.map((side: AutoMovieHumanSide, k: number): number =>
    (!limp ? 1 : side === limp.side ? 1 + limp.share : 1 - limp.share) * (varied?.[k] ?? 1));
}
