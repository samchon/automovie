import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Build the log-frequency decibel interpolator from already-read frequencies and levels. */
export function interpolateBandDecibels(
  frequencies: Float64Array,
  levels: Float64Array,
): (hz: number) => number {
  const count: number = frequencies.length;
  const places: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i)
    places[i] = AutoMovieGeometryMath.log(frequencies[i]!) / Math.LN2;
  let cursor: number = 0;
  return (hz: number): number => {
    const place: number = AutoMovieGeometryMath.log(hz) / Math.LN2;
    if (cursor > 0 && place <= places[cursor - 1]!) {
      let low: number = 0;
      let high: number = cursor;
      while (low < high) {
        const mid: number = (low + high) >> 1;
        if (places[mid]! < place) low = mid + 1;
        else high = mid;
      }
      cursor = low;
    } else {
      while (cursor < count && places[cursor]! < place) ++cursor;
    }
    if (cursor === 0) return levels[0]!;
    if (cursor === count) return levels[count - 1]!;
    const share: number =
      (place - places[cursor - 1]!) / (places[cursor]! - places[cursor - 1]!);
    return levels[cursor - 1]! + share * (levels[cursor]! - levels[cursor - 1]!);
  };
}
