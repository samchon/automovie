import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * At which share of a chain's length each of its links ends.
 *
 * A last link whose end is not known has the mean length of the others. In a chain
 * without length all links count the same.
 *
 * @param places The joints in order, and the place at which the last link ends if it is known.
 * @param count Number of the links.
 */
export function shareClipLengths(
  places: readonly IAutoMovieVector3[],
  count: number,
): readonly number[] {
  const lengths: number[] = places.slice(1).map((place, index) =>
    AutoMovieGeometryVector3.distance(place, places[index]!),
  );
  if (lengths.length < count)
    lengths.push(lengths.length ? lengths.reduce((
    sum,
    length,
  ) => sum + length, 0) / lengths.length : 0);
  const whole: number = lengths.reduce((sum, length) => sum + length, 0);
  let sum: number = 0;
  return lengths.map((length, index) => {
    sum += length;
    return index === count - 1
      ? 1
      : whole > 0
        ? sum / whole
        : (index + 1) / count;
  });
}
