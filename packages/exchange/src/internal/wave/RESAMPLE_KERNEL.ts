import { AutoMovieGeometryMath } from "@automovie/geometry";

import { RESAMPLE_ZERO_CROSSINGS } from "./RESAMPLE_ZERO_CROSSINGS";

/**
 * Samples of the Kaiser-windowed sinc from its centre to the last zero.
 *
 * Smith and Gossett, "A flexible sampling-rate conversion method" (ICASSP
 * 1984), interpolate adjacent entries. The table uses 512 intervals per
 * crossing. Kaiser's shape for attenuation A above 50 dB is 0.1102 (A − 8.7)
 * (Oppenheim and Schafer, Discrete-Time Signal Processing, 3rd ed., §7.6.1).
 */
export const RESAMPLE_KERNEL: Float64Array = ((): Float64Array => {
  const density: number = 512;
  const stopbandDb: number = 80;
  const beta: number = 0.1102 * (stopbandDb - 8.7);
  const entries: number = RESAMPLE_ZERO_CROSSINGS * density;
  const table: Float64Array = new Float64Array(entries + 1);
  const norm: number = AutoMovieGeometryMath.kaiserBesselI0(beta);
  for (let index: number = 0; index <= entries; ++index) {
    const u: number = index / density;
    const sinc: number =
      u === 0 ? 1 : AutoMovieGeometryMath.sin(Math.PI * u) / (Math.PI * u);
    const ratio: number = u / RESAMPLE_ZERO_CROSSINGS;
    table[index] =
      (sinc *
        AutoMovieGeometryMath.kaiserBesselI0(
          beta * Math.sqrt(Math.max(0, 1 - ratio * ratio)),
        )) /
      norm;
  }
  return table;
})();
