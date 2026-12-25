import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { IRoomToneSlope } from "./IRoomToneSlope";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Prepare first-order sections whose amplitude follows a power of frequency, so
 * white noise leaves them with octave energies on the tilt.
 *
 * White noise carries 10 log10(2) dB more energy each octave up, so the
 * amplitude must follow f^−a with a = (10 log10 2 − tilt) / (20 log10 2). A
 * real pole and a real zero in each octave, set a octaves apart, give that power
 * in the mean, with a ripple that falls with their spacing. The method is J. O.
 * Smith and H. F. Smith, "Closed Form Fractional Integration and
 * Differentiation via Real Exponentially Spaced Pole-Zero Pairs",
 * arXiv:1606.06154. Each frequency is prewarped for the bilinear transform. The
 * sections end at the first pair with a pole or zero at half the rate or above.
 */
export function prepareRoomToneSlope(
  tilt: number,
  rate: number,
  bandsHz: readonly number[],
): readonly IRoomToneSlope[] {
  const rise: number = (10 * AutoMovieGeometryMath.log(2)) / Math.LN10;
  const halfSpread: number = powBinary64(2, (tilt - rise) / (2 * rise) / 2);
  const slope: IRoomToneSlope[] = [];
  for (const hz of bandsHz) {
    const poleHz: number = hz * halfSpread;
    const zeroHz: number = hz / halfSpread;
    if (Math.max(poleHz, zeroHz) >= rate / 2) break;
    const pole: number = AutoMovieGeometryMath.tan((Math.PI * poleHz) / rate);
    const zero: number = AutoMovieGeometryMath.tan((Math.PI * zeroHz) / rate);
    slope.push({
      b0: (1 + zero) / (1 + pole),
      b1: (zero - 1) / (1 + pole),
      a1: (pole - 1) / (1 + pole),
    });
  }
  return slope;
}
