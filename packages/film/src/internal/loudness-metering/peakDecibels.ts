import { AutoMovieGeometryMath } from "@automovie/geometry";

/* Convert a linear true peak to dBTP, with no reading for digital silence. */
export function peakDecibels(peak: number): number | null {
  return peak === 0
    ? null
    : (20 * AutoMovieGeometryMath.log(peak)) / Math.LN10;
}
