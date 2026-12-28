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
  return (hz: number): number => {
    const place: number = AutoMovieGeometryMath.log(hz) / Math.LN2;
    let next: number = 0;
    while (next < count && places[next]! < place) ++next;
    if (next === 0) return levels[0]!;
    if (next === count) return levels[count - 1]!;
    const share: number =
      (place - places[next - 1]!) / (places[next]! - places[next - 1]!);
    return levels[next - 1]! + share * (levels[next]! - levels[next - 1]!);
  };
}
