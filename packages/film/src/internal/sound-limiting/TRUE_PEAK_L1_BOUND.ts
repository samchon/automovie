import { TRUE_PEAK_PHASES } from "./TRUE_PEAK_PHASES";

/** No interpolant exceeds the largest sample of its window times this. */
export const TRUE_PEAK_L1_BOUND: number = (1 + 1e-12) * Math.max(
  ...TRUE_PEAK_PHASES.map((taps: Float64Array): number =>
    taps.reduce((sum: number, tap: number): number => sum + Math.abs(tap), 0)),
);
