import type { IAutoMovieGaitTable } from "@automovie/interface";

/**
 * Convert observed milliseconds into a pure row in seconds.
 */
export function rowEquineIcelandicProfileData(
  speed: number,
  period: number,
  spread: number,
  fore: number,
  hind: number,
): IAutoMovieGaitTable.IRow {
  return {
    speed,
    stride: period / 1_000,
    deviation: spread / 1_000,
    stance: fore / 1_000,
    hindStance: hind / 1_000,
  };
}
