import type { IAutoMovieVehicle } from "@automovie/interface";

/**
 * Prepare the drive's ratio of a stroke at a stroke rate, the rate held inside
 * the rhythm's measured range.
 */
export function prepareRhythm(
  table: IAutoMovieVehicle.IRhythm,
): (rate: number) => number {
  return (rate: number): number => {
    const held: number = Math.min(Math.max(rate, table.minimum), table.maximum);
    return table.slope * held + table.intercept;
  };
}
