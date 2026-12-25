import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Linear gain floor (`1e-10`, dimensionless amplitude ratio = `-200 dB`), well
 * below 24-bit PCM dynamic range (`144 dB`), preventing `-Infinity` in log-
 * magnitude cepstral filtering for any non-negative linear band gain.
 */
const MINIMUM_BAND_GAIN: number = 1e-10;

/**
 * Prepare the level in decibels at any frequency from the levels of bands.
 *
 * It is interpolated over the logarithm of the frequency between two centres and
 * constant beyond the first and the last. The bands lie by rising frequency.
 */
export function bandDecibels(
  bands: readonly { readonly hz: number; readonly gain: number }[],
): (hz: number) => number {
  const places: number[] = bands.map(
    ({ hz }): number => AutoMovieGeometryMath.log(hz) / Math.LN2,
  );
  // A band without any sound left lies 200 dB down.
  const levels: number[] = bands.map(
    ({ gain }): number =>
      (20 * AutoMovieGeometryMath.log(Math.max(gain, MINIMUM_BAND_GAIN))) /
      Math.LN10,
  );
  return (hz: number): number => {
    const place: number = AutoMovieGeometryMath.log(hz) / Math.LN2;
    let next: number = 0;
    while (next < places.length && places[next]! < place) ++next;
    if (next === 0) return levels[0]!;
    if (next === places.length) return levels[next - 1]!;
    const share: number = (place -
      places[next -
      1]!) /
      (places[next]! -
      places[next -
      1]!);
    return levels[next - 1]! + share * (levels[next]! - levels[next - 1]!);
  };
}
