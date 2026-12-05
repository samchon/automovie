import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Exact finite single-component support; no magnitude normalization or axis
 * tolerance.
 */
export function cardinal(axis: IAutoMovieVector3): number | undefined {
  const x: number = axis.x;
  const y: number = axis.y;
  const z: number = axis.z;
  if (x !== 0 && y === 0 && z === 0) return 0;
  if (x === 0 && y !== 0 && z === 0) return 1;
  return x === 0 && y === 0 && z !== 0 ? 2 : undefined;
}
