import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * The needed shift's weight at one action second. Only the active edge's
 * minimum-jerk polynomial is evaluated. Overlapping ramps are shortened
 * proportionally, so the two eased edges meet at full weight.
 */
export function prepareWeightAt(
  window: IAutoMovieMotionHumanBalance.Window,
): (t: number) => number {
  if (window === null) return (): number => 0;
  const { start, end, phase, weight }: NonNullable<IAutoMovieMotionHumanBalance.Window> =
    window;
  const rise: number = window.ramp.in;
  const fall: number = window.ramp.out;
  const { share: ease } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    if (t < start || end <= t) return 0;
    if (phase !== undefined && (t < phase.start || phase.end <= t)) return 0;
    const into: number = t - start;
    const out: number = end - t;
    if (into < rise) return weight * ease(into / rise);
    if (out < fall) return weight * ease(out / fall);
    return weight;
  };
}
