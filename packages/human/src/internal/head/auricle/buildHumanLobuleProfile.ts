import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * Spread the anterior lobule along the auricular axis. The measured
 * height falls almost as fast as the path advances here, compressing
 * consecutive rings against each other. Keep all controls outside the
 * lobule, especially the root port and the conchal floor, unchanged.
 */
export function buildHumanLobuleProfile(
  relief: IAutoMovieLoftRelief,
  centre: readonly [row: number, column: number],
  span: readonly [rows: number, columns: number],
  liftMm: number,
): IAutoMovieLoftRelief {
  const [row, column] = centre;
  const [along, across] = span;
  const heights = relief.heights.slice();
  for (let i = 1 - along; i < along; ++i) {
    const rise = liftMm * (1 + Math.cos(Math.PI * i / along)) / 2;
    for (let j = 1 - across; j < across; ++j) {
      const k = (row + i) * relief.columns + column + j;
      heights[k] = heights[k]! + rise * (1 + Math.cos(Math.PI * j / across)) / 2;
    }
  }
  return { ...relief, heights };
}
