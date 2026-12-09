import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * Zero the terminal control rows of a uniform cubic B-spline relief whose
 * support reaches or exceeds `poleStationMm` so the relief evaluates
 * identically to `[0, 0, 0]` at the collapsed pole without modifying any row
 * outside the terminal support.
 *
 * Basis: `Derived` (exact B-spline local support clamping for engine
 * `admitPole` vanishing-relief admission).
 */
export function clampHumanAuricleReliefAtPole(
  relief: IAutoMovieLoftRelief,
  poleStationMm: number,
): IAutoMovieLoftRelief {
  const s0: number = relief.stations.start;
  const s1: number = relief.stations.end;
  if (poleStationMm >= s1 || poleStationMm <= s0) return relief;
  const uPole: number = ((poleStationMm - s0) / (s1 - s0)) * (relief.rows - 3);
  const firstZeroRow: number = Math.min(
    relief.rows - 4,
    Math.max(0, Math.floor(uPole)),
  );
  const heights: number[] = Array.from(relief.heights);
  for (let r: number = firstZeroRow; r < relief.rows; ++r) {
    const base: number = r * relief.columns;
    for (let c: number = 0; c < relief.columns; ++c) heights[base + c] = 0;
  }
  return { ...relief, heights };
}
