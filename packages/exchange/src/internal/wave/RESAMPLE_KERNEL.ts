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
  const quarter: number = density / 2;
  const stopbandDb: number = 80;
  const beta: number = 0.1102 * (stopbandDb - 8.7);
  const entries: number = RESAMPLE_ZERO_CROSSINGS * density;
  const table: Float64Array = new Float64Array(entries + 1);
  const norm: number = AutoMovieGeometryMath.kaiserBesselI0(beta);
  // Precompute one quarter-wave of sin(pi * k / density) via unit-circle rotation
  // (2 trig evaluations instead of `entries` per-sample calls).
  const quarterSin: Float64Array = new Float64Array(quarter + 1);
  quarterSin[0] = 0;
  quarterSin[quarter] = 1;
  const step: number = Math.PI / density;
  const stepCos: number = AutoMovieGeometryMath.cos(step);
  const stepSin: number = AutoMovieGeometryMath.sin(step);
  let c: number = 1;
  let s: number = 0;
  for (let k: number = 1; k < quarter; ++k) {
    const nextC: number = c * stepCos - s * stepSin;
    const nextS: number = s * stepCos + c * stepSin;
    c = nextC;
    s = nextS;
    quarterSin[k] = s;
  }
  table[0] = 1;
  for (let index: number = 1; index <= entries; ++index) {
    const rem: number = index & (density - 1);
    if (rem === 0) continue;
    const u: number = index / density;
    const sign: number = (index & density) === 0 ? 1 : -1;
    const sinValue: number =
      sign * quarterSin[rem <= quarter ? rem : density - rem]!;
    const sinc: number = sinValue / (Math.PI * u);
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
