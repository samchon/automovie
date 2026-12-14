import type { IAutoMovieLightChannelProperty } from "@automovie/interface";

/**
 * A finite scalar lies inside one light property's documented range.
 */
export function prepareLightValueInBounds(
  { min, max, inclusiveMin }: IAutoMovieLightChannelProperty["bounds"],
): (value: number) => boolean {
  return (value: number): boolean =>
    (inclusiveMin ? value >= min : value > min) && value <= max;
}
