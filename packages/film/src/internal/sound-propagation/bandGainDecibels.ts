import { AutoMovieGeometryMath } from "@automovie/geometry";

import { MINIMUM_BAND_GAIN } from "./MINIMUM_BAND_GAIN";

/** Convert amplitude gain to decibels with a finite floor for silent bands. */
export function bandGainDecibels(gain: number): number {
  return (20 * AutoMovieGeometryMath.log(Math.max(gain, MINIMUM_BAND_GAIN))) / Math.LN10;
}
