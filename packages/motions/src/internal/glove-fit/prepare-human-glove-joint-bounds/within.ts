import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * Whether a joint value swept `travel` either way stays inside its range,
 * bounds included.
 */
export function within(
  value: number,
  travel: number,
  bounds: IAutoMovieAngleRange,
): boolean {
  return value - travel >= bounds.min && value + travel <= bounds.max;
}
